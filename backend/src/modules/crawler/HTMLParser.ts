import { Injectable } from '@nestjs/common';
import { Logger } from '../../utils/logger';
import * as cheerio from 'cheerio';
import { URL } from 'url';

export interface ParsedPage {
  metadata: PageMetadata;
  content: PageContent;
  links: PageLinks;
  media: PageMedia;
  structured: StructuredData;
  technical: TechnicalData;
  seo: SEOData;
}

export interface PageMetadata {
  title?: string;
  description?: string;
  keywords?: string;
  author?: string;
  language?: string;
  charset?: string;
  viewport?: string;
  robots?: string;
  canonical?: string;
  alternates?: Array<{ href: string; hreflang: string }>;
}

export interface PageContent {
  text: string;
  wordCount: number;
  h1?: string;
  h2: string[];
  h3: string[];
  h4: string[];
  h5: string[];
  h6: string[];
  paragraphs: string[];
  lists: Array<{ type: 'ul' | 'ol'; items: string[] }>;
  tables: Array<{ headers: string[]; rows: string[][] }>;
}

export interface PageLinks {
  internal: Array<{
    href: string;
    text: string;
    title?: string;
    rel?: string;
    nofollow: boolean;
  }>;
  external: Array<{
    href: string;
    text: string;
    title?: string;
    rel?: string;
    nofollow: boolean;
    domain: string;
  }>;
  mailto: string[];
  tel: string[];
}

export interface PageMedia {
  images: Array<{
    src: string;
    alt?: string;
    title?: string;
    width?: number;
    height?: number;
    loading?: string;
  }>;
  videos: Array<{
    src: string;
    poster?: string;
    duration?: number;
  }>;
  iframes: Array<{
    src: string;
    title?: string;
  }>;
}

export interface StructuredData {
  jsonLd: any[];
  microdata: any[];
  rdfa: any[];
  openGraph: Record<string, string>;
  twitterCard: Record<string, string>;
}

export interface TechnicalData {
  scripts: Array<{
    src?: string;
    inline: boolean;
    async: boolean;
    defer: boolean;
    type?: string;
  }>;
  stylesheets: Array<{
    href?: string;
    inline: boolean;
    media?: string;
  }>;
  fonts: string[];
  favicons: Array<{
    href: string;
    type?: string;
    sizes?: string;
  }>;
}

export interface SEOData {
  titleLength: number;
  descriptionLength: number;
  hasH1: boolean;
  h1Count: number;
  imagesMissingAlt: number;
  linkStats: {
    total: number;
    internal: number;
    external: number;
    nofollow: number;
    broken: number;
  };
  contentDepth: number; // heading levels used
  readability: {
    averageWordsPerSentence: number;
    averageWordsPerParagraph: number;
  };
}

@Injectable()
export class HTMLParser {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('HTMLParser');
  }

  public parse(html: string, baseUrl: string): ParsedPage {
    this.logger.debug(`Parsing HTML for: ${baseUrl}`);

    const $ = cheerio.load(html);

    return {
      metadata: this.parseMetadata($),
      content: this.parseContent($),
      links: this.parseLinks($, baseUrl),
      media: this.parseMedia($, baseUrl),
      structured: this.parseStructuredData($),
      technical: this.parseTechnicalData($),
      seo: this.parseSEOData($),
    };
  }

  private parseMetadata($: cheerio.CheerioAPI): PageMetadata {
    return {
      title: $('title').text().trim() || undefined,
      description: $('meta[name="description"]').attr('content')?.trim(),
      keywords: $('meta[name="keywords"]').attr('content')?.trim(),
      author: $('meta[name="author"]').attr('content')?.trim(),
      language: $('html').attr('lang') || $('meta[http-equiv="content-language"]').attr('content'),
      charset: $('meta[charset]').attr('charset') || $('meta[http-equiv="content-type"]').attr('content'),
      viewport: $('meta[name="viewport"]').attr('content'),
      robots: $('meta[name="robots"]').attr('content'),
      canonical: $('link[rel="canonical"]').attr('href'),
      alternates: $('link[rel="alternate"]')
        .map((_, el) => ({
          href: $(el).attr('href') || '',
          hreflang: $(el).attr('hreflang') || '',
        }))
        .get(),
    };
  }

  private parseContent($: cheerio.CheerioAPI): PageContent {
    // Remove non-content elements
    $('script, style, nav, header, footer, aside, iframe').remove();

    // Extract text
    const text = $('body').text().replace(/\s+/g, ' ').trim();
    const words = text.split(/\s+/);

    // Extract headings
    const h1 = $('h1').first().text().trim() || undefined;
    const h2 = $('h2').map((_, el) => $(el).text().trim()).get();
    const h3 = $('h3').map((_, el) => $(el).text().trim()).get();
    const h4 = $('h4').map((_, el) => $(el).text().trim()).get();
    const h5 = $('h5').map((_, el) => $(el).text().trim()).get();
    const h6 = $('h6').map((_, el) => $(el).text().trim()).get();

    // Extract paragraphs
    const paragraphs = $('p')
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(p => p.length > 0);

    // Extract lists
    const lists: Array<{ type: 'ul' | 'ol'; items: string[] }> = [];

    $('ul, ol').each((_, listEl) => {
      const type = $(listEl).prop('tagName').toLowerCase() as 'ul' | 'ol';
      const items = $(listEl)
        .find('> li')
        .map((_, li) => $(li).text().trim())
        .get();

      if (items.length > 0) {
        lists.push({ type, items });
      }
    });

    // Extract tables
    const tables: Array<{ headers: string[]; rows: string[][] }> = [];

    $('table').each((_, tableEl) => {
      const headers = $(tableEl)
        .find('thead th, tr:first-child th')
        .map((_, th) => $(th).text().trim())
        .get();

      const rows: string[][] = [];

      $(tableEl)
        .find('tbody tr, tr')
        .each((_, tr) => {
          const cells = $(tr)
            .find('td')
            .map((_, td) => $(td).text().trim())
            .get();

          if (cells.length > 0) {
            rows.push(cells);
          }
        });

      if (rows.length > 0) {
        tables.push({ headers, rows });
      }
    });

    return {
      text,
      wordCount: words.length,
      h1,
      h2,
      h3,
      h4,
      h5,
      h6,
      paragraphs,
      lists,
      tables,
    };
  }

  private parseLinks($: cheerio.CheerioAPI, baseUrl: string): PageLinks {
    const baseDomain = this.getDomain(baseUrl);

    const internal: PageLinks['internal'] = [];
    const external: PageLinks['external'] = [];
    const mailto: string[] = [];
    const tel: string[] = [];

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (!href) return;

      const text = $(el).text().trim();
      const title = $(el).attr('title');
      const rel = $(el).attr('rel');
      const nofollow = rel?.includes('nofollow') || false;

      // Handle mailto and tel links
      if (href.startsWith('mailto:')) {
        mailto.push(href.substring(7));
        return;
      }

      if (href.startsWith('tel:')) {
        tel.push(href.substring(4));
        return;
      }

      // Skip hash and javascript links
      if (href.startsWith('#') || href.startsWith('javascript:')) {
        return;
      }

      try {
        const absoluteUrl = new URL(href, baseUrl).href;
        const linkDomain = this.getDomain(absoluteUrl);

        if (this.isSameDomain(linkDomain, baseDomain)) {
          internal.push({
            href: absoluteUrl,
            text,
            title,
            rel,
            nofollow,
          });
        } else {
          external.push({
            href: absoluteUrl,
            text,
            title,
            rel,
            nofollow,
            domain: linkDomain,
          });
        }
      } catch (error) {
        // Invalid URL
      }
    });

    return {
      internal,
      external,
      mailto,
      tel,
    };
  }

  private parseMedia($: cheerio.CheerioAPI, baseUrl: string): PageMedia {
    // Images
    const images: PageMedia['images'] = $('img')
      .map((_, el) => {
        const src = $(el).attr('src');
        if (!src) return null;

        return {
          src: this.resolveUrl(src, baseUrl),
          alt: $(el).attr('alt'),
          title: $(el).attr('title'),
          width: this.parseNumber($(el).attr('width')),
          height: this.parseNumber($(el).attr('height')),
          loading: $(el).attr('loading'),
        };
      })
      .get()
      .filter((img): img is NonNullable<typeof img> => img !== null);

    // Videos
    const videos: PageMedia['videos'] = $('video')
      .map((_, el) => ({
        src: this.resolveUrl($(el).attr('src') || '', baseUrl),
        poster: $(el).attr('poster'),
        duration: this.parseNumber($(el).attr('duration')),
      }))
      .get();

    // iFrames
    const iframes: PageMedia['iframes'] = $('iframe')
      .map((_, el) => ({
        src: $(el).attr('src') || '',
        title: $(el).attr('title'),
      }))
      .get();

    return {
      images,
      videos,
      iframes,
    };
  }

  private parseStructuredData($: cheerio.CheerioAPI): StructuredData {
    // JSON-LD
    const jsonLd: any[] = [];

    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const content = $(el).html();
        if (content) {
          jsonLd.push(JSON.parse(content));
        }
      } catch (error) {
        // Invalid JSON
      }
    });

    // Open Graph
    const openGraph: Record<string, string> = {};

    $('meta[property^="og:"]').each((_, el) => {
      const property = $(el).attr('property');
      const content = $(el).attr('content');

      if (property && content) {
        openGraph[property] = content;
      }
    });

    // Twitter Card
    const twitterCard: Record<string, string> = {};

    $('meta[name^="twitter:"]').each((_, el) => {
      const name = $(el).attr('name');
      const content = $(el).attr('content');

      if (name && content) {
        twitterCard[name] = content;
      }
    });

    // Microdata and RDFa would require more complex parsing
    return {
      jsonLd,
      microdata: [],
      rdfa: [],
      openGraph,
      twitterCard,
    };
  }

  private parseTechnicalData($: cheerio.CheerioAPI): TechnicalData {
    // Scripts
    const scripts: TechnicalData['scripts'] = $('script')
      .map((_, el) => ({
        src: $(el).attr('src'),
        inline: !$(el).attr('src'),
        async: $(el).attr('async') !== undefined,
        defer: $(el).attr('defer') !== undefined,
        type: $(el).attr('type'),
      }))
      .get();

    // Stylesheets
    const stylesheets: TechnicalData['stylesheets'] = $('link[rel="stylesheet"], style')
      .map((_, el) => ({
        href: $(el).attr('href'),
        inline: $(el).prop('tagName').toLowerCase() === 'style',
        media: $(el).attr('media'),
      }))
      .get();

    // Fonts
    const fonts: string[] = $('link[href*="font"], link[href*="gstatic"]')
      .map((_, el) => $(el).attr('href') || '')
      .get()
      .filter(href => href.length > 0);

    // Favicons
    const favicons: TechnicalData['favicons'] = $('link[rel*="icon"]')
      .map((_, el) => ({
        href: $(el).attr('href') || '',
        type: $(el).attr('type'),
        sizes: $(el).attr('sizes'),
      }))
      .get();

    return {
      scripts,
      stylesheets,
      fonts,
      favicons,
    };
  }

  private parseSEOData($: cheerio.CheerioAPI): SEOData {
    const title = $('title').text();
    const description = $('meta[name="description"]').attr('content') || '';
    const h1Elements = $('h1');

    // Count images without alt
    const imagesMissingAlt = $('img').filter((_, el) => !$(el).attr('alt')).length;

    // Link stats
    const allLinks = $('a[href]');
    const internalLinks = allLinks.filter((_, el) => {
      const href = $(el).attr('href');
      return href && (href.startsWith('/') || href.startsWith('#'));
    });
    const externalLinks = allLinks.length - internalLinks.length;
    const nofollowLinks = allLinks.filter((_, el) => $(el).attr('rel')?.includes('nofollow')).length;

    // Content depth (max heading level)
    let contentDepth = 0;
    if ($('h6').length > 0) contentDepth = 6;
    else if ($('h5').length > 0) contentDepth = 5;
    else if ($('h4').length > 0) contentDepth = 4;
    else if ($('h3').length > 0) contentDepth = 3;
    else if ($('h2').length > 0) contentDepth = 2;
    else if ($('h1').length > 0) contentDepth = 1;

    // Readability
    const paragraphs = $('p');
    let totalWords = 0;
    let totalSentences = 0;

    paragraphs.each((_, p) => {
      const text = $(p).text();
      const words = text.split(/\s+/).filter(w => w.length > 0);
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);

      totalWords += words.length;
      totalSentences += sentences.length;
    });

    const averageWordsPerParagraph = paragraphs.length > 0 ? totalWords / paragraphs.length : 0;
    const averageWordsPerSentence = totalSentences > 0 ? totalWords / totalSentences : 0;

    return {
      titleLength: title.length,
      descriptionLength: description.length,
      hasH1: h1Elements.length > 0,
      h1Count: h1Elements.length,
      imagesMissingAlt,
      linkStats: {
        total: allLinks.length,
        internal: internalLinks.length,
        external: externalLinks,
        nofollow: nofollowLinks,
        broken: 0, // Would need to actually check URLs
      },
      contentDepth,
      readability: {
        averageWordsPerSentence: Math.round(averageWordsPerSentence * 10) / 10,
        averageWordsPerParagraph: Math.round(averageWordsPerParagraph * 10) / 10,
      },
    };
  }

  // Helper methods
  private getDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  }

  private isSameDomain(domain1: string, domain2: string): boolean {
    const normalize = (d: string) => d.replace(/^www\./, '');
    return normalize(domain1) === normalize(domain2);
  }

  private resolveUrl(url: string, baseUrl: string): string {
    try {
      return new URL(url, baseUrl).href;
    } catch {
      return url;
    }
  }

  private parseNumber(value: string | undefined): number | undefined {
    if (!value) return undefined;
    const num = parseInt(value, 10);
    return isNaN(num) ? undefined : num;
  }

  // Extract specific data types
  public extractTitle(html: string): string | undefined {
    const $ = cheerio.load(html);
    return $('title').text().trim() || undefined;
  }

  public extractMetaDescription(html: string): string | undefined {
    const $ = cheerio.load(html);
    return $('meta[name="description"]').attr('content');
  }

  public extractH1(html: string): string | undefined {
    const $ = cheerio.load(html);
    return $('h1').first().text().trim() || undefined;
  }

  public extractCanonical(html: string): string | undefined {
    const $ = cheerio.load(html);
    return $('link[rel="canonical"]').attr('href');
  }

  public extractRobots(html: string): string | undefined {
    const $ = cheerio.load(html);
    return $('meta[name="robots"]').attr('content');
  }

  public extractAllLinks(html: string, baseUrl: string): string[] {
    const $ = cheerio.load(html);
    const links: string[] = [];

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
        try {
          links.push(new URL(href, baseUrl).href);
        } catch {
          // Invalid URL
        }
      }
    });

    return links;
  }

  public extractImages(html: string, baseUrl: string): Array<{ src: string; alt?: string }> {
    const $ = cheerio.load(html);

    return $('img')
      .map((_, el) => ({
        src: this.resolveUrl($(el).attr('src') || '', baseUrl),
        alt: $(el).attr('alt'),
      }))
      .get();
  }

  public extractSchemaTypes(html: string): string[] {
    const $ = cheerio.load(html);
    const types: Set<string> = new Set();

    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const content = $(el).html();
        if (content) {
          const data = JSON.parse(content);
          if (data['@type']) {
            if (Array.isArray(data['@type'])) {
              data['@type'].forEach((t: string) => types.add(t));
            } else {
              types.add(data['@type']);
            }
          }
        }
      } catch {
        // Invalid JSON
      }
    });

    return Array.from(types);
  }

  public extractMainContent(html: string): string {
    const $ = cheerio.load(html);

    // Remove non-content elements
    $('script, style, nav, header, footer, aside, iframe, noscript').remove();

    // Try to find main content area
    let content = $('main, article, [role="main"]').first().text();

    // Fallback to body if no main content found
    if (!content || content.trim().length === 0) {
      content = $('body').text();
    }

    return content.replace(/\s+/g, ' ').trim();
  }
}

export default HTMLParser;
