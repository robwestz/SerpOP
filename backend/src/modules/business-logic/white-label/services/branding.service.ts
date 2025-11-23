import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import * as sharp from 'sharp';
import { Logo, LogoType, LogoPosition } from '../../white-label/entities/logo.entity';
import { WhiteLabelConfig } from '../../white-label/entities/white-label-config.entity';

export interface ColorPalette {
  primary: { name: string; hex: string; rgb: string; hsl: string };
  secondary: { name: string; hex: string; rgb: string; hsl: string };
  accent: { name: string; hex: string; rgb: string; hsl: string };
  success: { name: string; hex: string; rgb: string; hsl: string };
  warning: { name: string; hex: string; rgb: string; hsl: string };
  error: { name: string; hex: string; rgb: string; hsl: string };
  info: { name: string; hex: string; rgb: string; hsl: string };
  neutral: Record<string, any>;
}

export interface FontSettings {
  headingFont: {
    name: string;
    family: string;
    category: string;
    googleFontId?: string;
    fallback: string;
  };
  bodyFont: {
    name: string;
    family: string;
    category: string;
    googleFontId?: string;
    fallback: string;
  };
  monoFont: {
    name: string;
    family: string;
    category: string;
    googleFontId?: string;
    fallback: string;
  };
  fontSizeBase: number;
  fontSizeScale: number;
  lineHeight: number;
  letterSpacing: number;
}

/**
 * Branding Service
 * Manages logos, colors, fonts, CSS, and favicon
 */
@Injectable()
export class BrandingService {
  private readonly logger = new Logger(BrandingService.name);
  private readonly CACHE_PREFIX = 'branding';
  private readonly CACHE_TTL = 3600; // 1 hour

  constructor(
    @InjectRepository(Logo)
    private logoRepository: Repository<Logo>,
    @InjectRepository(WhiteLabelConfig)
    private configRepository: Repository<WhiteLabelConfig>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * Get tenant branding configuration
   */
  async getBranding(tenantId: string) {
    const cacheKey = `${this.CACHE_PREFIX}:${tenantId}`;
    const cached = await this.cacheManager.get(cacheKey);

    if (cached) {
      return cached;
    }

    const [logos, config] = await Promise.all([
      this.logoRepository.find({ where: { tenantId } }),
      this.configRepository.findOne({ where: { tenantId } }),
    ]);

    const branding = {
      logos,
      colors: config?.colors || this.getDefaultColors(),
      css: config?.customCss || '',
      fonts: config?.metadata?.fonts || this.getDefaultFonts(),
      favicon: logos.find((l) => l.type === LogoType.FAVICON),
    };

    await this.cacheManager.set(cacheKey, branding, this.CACHE_TTL);
    return branding;
  }

  /**
   * Update branding configuration
   */
  async updateBranding(tenantId: string, updates: any) {
    this.logger.log(`Updating branding for tenant ${tenantId}`);

    const config = await this.configRepository.findOne({ where: { tenantId } });
    if (!config) {
      throw new NotFoundException('White-label config not found');
    }

    if (updates.colors) {
      config.colors = { ...config.colors, ...updates.colors };
    }

    if (updates.css) {
      this.validateCSS(updates.css);
      config.customCss = updates.css;
    }

    if (updates.fonts) {
      config.metadata = {
        ...config.metadata,
        fonts: updates.fonts,
      };
    }

    const saved = await this.configRepository.save(config);
    await this.invalidateCache(tenantId);

    return saved;
  }

  /**
   * Upload logo
   */
  async uploadLogo(
    tenantId: string,
    file: Express.Multer.File,
    type: LogoType,
    altText: string,
    position: LogoPosition = LogoPosition.LEFT,
  ) {
    this.logger.log(`Uploading ${type} logo for tenant ${tenantId}`);

    // Validate file
    this.validateImageFile(file);

    // Optimize image with sharp
    const imageBuffer = await sharp(file.buffer)
      .withMetadata()
      .toBuffer({ withMetadata: true });

    const metadata = await sharp(file.buffer).metadata();

    // Generate URL (in production, upload to S3)
    const url = `${process.env.FILE_STORAGE_URL || '/uploads'}/${tenantId}/${type}-${Date.now()}.${metadata.format}`;

    // Create dark version for logos (for dark mode support)
    let urlDark: string | undefined;
    if (type === LogoType.PRIMARY || type === LogoType.SECONDARY) {
      // Generate dark version by inverting colors
      const darkBuffer = await sharp(file.buffer)
        .negate()
        .withMetadata()
        .toBuffer({ withMetadata: true });

      urlDark = `${process.env.FILE_STORAGE_URL || '/uploads'}/${tenantId}/${type}-dark-${Date.now()}.${metadata.format}`;
      // In production, save darkBuffer to storage
    }

    // Check if logo of this type exists
    let logo = await this.logoRepository.findOne({
      where: { tenantId, type },
    });

    if (logo) {
      // Update existing
      logo.url = url;
      logo.urlDark = urlDark;
      logo.width = metadata.width || 0;
      logo.height = metadata.height || 0;
      logo.altText = altText;
      logo.position = position;
      logo.fileSize = imageBuffer.length;
      logo.format = metadata.format || 'png';
    } else {
      // Create new
      logo = this.logoRepository.create({
        tenantId,
        type,
        url,
        urlDark,
        width: metadata.width || 0,
        height: metadata.height || 0,
        position,
        altText,
        fileSize: imageBuffer.length,
        format: metadata.format || 'png',
      });
    }

    const saved = await this.logoRepository.save(logo);
    await this.invalidateCache(tenantId);

    return {
      logo: saved,
      url,
      urlDark,
      dimensions: {
        width: metadata.width,
        height: metadata.height,
      },
    };
  }

  /**
   * Delete logo
   */
  async deleteLogo(tenantId: string, logoId: string) {
    this.logger.log(`Deleting logo ${logoId} for tenant ${tenantId}`);

    const logo = await this.logoRepository.findOne({
      where: { id: logoId, tenantId },
    });

    if (!logo) {
      throw new NotFoundException('Logo not found');
    }

    await this.logoRepository.remove(logo);
    await this.invalidateCache(tenantId);

    return { success: true };
  }

  /**
   * Get logo
   */
  async getLogo(tenantId: string, logoId: string) {
    const logo = await this.logoRepository.findOne({
      where: { id: logoId, tenantId },
    });

    if (!logo) {
      throw new NotFoundException('Logo not found');
    }

    return logo;
  }

  /**
   * Get all logos for tenant
   */
  async getTenantLogos(tenantId: string) {
    return this.logoRepository.find({ where: { tenantId } });
  }

  /**
   * Update custom CSS
   */
  async updateCustomCSS(tenantId: string, css: string) {
    this.validateCSS(css);

    const config = await this.configRepository.findOne({ where: { tenantId } });
    if (!config) {
      throw new NotFoundException('Config not found');
    }

    config.customCss = css;
    const saved = await this.configRepository.save(config);
    await this.invalidateCache(tenantId);

    return saved;
  }

  /**
   * Update fonts
   */
  async updateFonts(tenantId: string, fonts: FontSettings) {
    this.validateFonts(fonts);

    const config = await this.configRepository.findOne({ where: { tenantId } });
    if (!config) {
      throw new NotFoundException('Config not found');
    }

    config.metadata = {
      ...config.metadata,
      fonts,
    };

    const saved = await this.configRepository.save(config);
    await this.invalidateCache(tenantId);

    return saved;
  }

  /**
   * Update favicon
   */
  async updateFavicon(
    tenantId: string,
    file: Express.Multer.File,
    altText: string = 'Favicon',
  ) {
    this.logger.log(`Updating favicon for tenant ${tenantId}`);

    return this.uploadLogo(
      tenantId,
      file,
      LogoType.FAVICON,
      altText,
      LogoPosition.CENTER,
    );
  }

  /**
   * Generate color palette variations
   */
  generateColorPalette(baseColor: string): ColorPalette {
    // Simple color generation - in production, use a library like chroma.js
    const hex = baseColor.startsWith('#') ? baseColor : `#${baseColor}`;

    const primary = this.colorToFormats(hex);
    const secondary = this.colorToFormats(this.lightenColor(hex, 20));
    const accent = this.colorToFormats(this.darkenColor(hex, 20));

    return {
      primary,
      secondary,
      accent,
      success: this.colorToFormats('#10b981'),
      warning: this.colorToFormats('#f59e0b'),
      error: this.colorToFormats('#ef4444'),
      info: this.colorToFormats('#3b82f6'),
      neutral: {
        50: this.colorToFormats('#f9fafb'),
        100: this.colorToFormats('#f3f4f6'),
        200: this.colorToFormats('#e5e7eb'),
        300: this.colorToFormats('#d1d5db'),
        400: this.colorToFormats('#9ca3af'),
        500: this.colorToFormats('#6b7280'),
        600: this.colorToFormats('#4b5563'),
        700: this.colorToFormats('#374151'),
        800: this.colorToFormats('#1f2937'),
        900: this.colorToFormats('#111827'),
      },
    };
  }

  /**
   * Validate color contrast (WCAG compliance)
   */
  validateColorContrast(
    foreground: string,
    background: string,
  ): {
    ratio: number;
    wcagAA: boolean;
    wcagAAA: boolean;
  } {
    const fgLum = this.getLuminance(foreground);
    const bgLum = this.getLuminance(background);

    const lighter = Math.max(fgLum, bgLum);
    const darker = Math.min(fgLum, bgLum);
    const ratio = (lighter + 0.05) / (darker + 0.05);

    return {
      ratio: Math.round(ratio * 100) / 100,
      wcagAA: ratio >= 4.5,
      wcagAAA: ratio >= 7,
    };
  }

  // Private helper methods

  private validateImageFile(file: Express.Multer.File) {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedMimes = ['image/jpeg', 'image/png', 'image/svg+xml', 'image/webp'];

    if (file.size > maxSize) {
      throw new BadRequestException('File size exceeds 5MB limit');
    }

    if (!allowedMimes.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only JPEG, PNG, SVG, and WebP allowed');
    }
  }

  private validateCSS(css: string) {
    // Basic XSS prevention - block script tags and potentially dangerous properties
    const dangerous = /<script|javascript:|expression\(|@import/gi;
    if (dangerous.test(css)) {
      throw new BadRequestException('CSS contains potentially dangerous content');
    }

    if (css.length > 50000) {
      throw new BadRequestException('CSS exceeds 50KB limit');
    }
  }

  private validateFonts(fonts: FontSettings) {
    if (!fonts.headingFont || !fonts.bodyFont) {
      throw new BadRequestException('Heading and body fonts are required');
    }

    if (fonts.fontSizeBase < 10 || fonts.fontSizeBase > 24) {
      throw new BadRequestException('Base font size must be between 10 and 24');
    }

    if (fonts.lineHeight < 1 || fonts.lineHeight > 2) {
      throw new BadRequestException('Line height must be between 1 and 2');
    }
  }

  private colorToFormats(hex: string) {
    const rgb = this.hexToRgb(hex);
    const hsl = this.rgbToHsl(rgb);

    return {
      name: hex,
      hex,
      rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    };
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 };
  }

  private rgbToHsl(rgb: { r: number; g: number; b: number }) {
    const r = rgb.r / 255;
    const g = rgb.g / 255;
    const b = rgb.b / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0,
      s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / d + 2) / 6;
          break;
        case b:
          h = ((r - g) / d + 4) / 6;
          break;
      }
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }

  private lightenColor(hex: string, percent: number): string {
    const rgb = this.hexToRgb(hex);
    const amount = Math.floor(255 * (percent / 100));

    return this.rgbToHex({
      r: Math.min(255, rgb.r + amount),
      g: Math.min(255, rgb.g + amount),
      b: Math.min(255, rgb.b + amount),
    });
  }

  private darkenColor(hex: string, percent: number): string {
    const rgb = this.hexToRgb(hex);
    const amount = Math.floor(255 * (percent / 100));

    return this.rgbToHex({
      r: Math.max(0, rgb.r - amount),
      g: Math.max(0, rgb.g - amount),
      b: Math.max(0, rgb.b - amount),
    });
  }

  private rgbToHex(rgb: { r: number; g: number; b: number }): string {
    return (
      '#' +
      [rgb.r, rgb.g, rgb.b]
        .map((x) => {
          const hex = x.toString(16);
          return hex.length === 1 ? '0' + hex : hex;
        })
        .join('')
    );
  }

  private getLuminance(hex: string): number {
    const rgb = this.hexToRgb(hex);
    const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((x) => {
      x = x / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  private async invalidateCache(tenantId: string) {
    await this.cacheManager.del(`${this.CACHE_PREFIX}:${tenantId}`);
  }

  private getDefaultColors() {
    return {
      primary: '#3b82f6',
      secondary: '#8b5cf6',
      accent: '#ec4899',
      background: '#ffffff',
      text: '#1f2937',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
    };
  }

  private getDefaultFonts(): FontSettings {
    return {
      headingFont: {
        name: 'Inter',
        family: 'Inter',
        category: 'sans-serif',
        fallback: 'sans-serif',
      },
      bodyFont: {
        name: 'Inter',
        family: 'Inter',
        category: 'sans-serif',
        fallback: 'sans-serif',
      },
      monoFont: {
        name: 'Fira Code',
        family: 'Fira Code',
        category: 'monospace',
        fallback: 'monospace',
      },
      fontSizeBase: 16,
      fontSizeScale: 1.25,
      lineHeight: 1.5,
      letterSpacing: 0,
    };
  }
}
