/**
 * URL parsing and manipulation utilities
 */

export class URLUtils {
  /**
   * Parse URL into components
   */
  static parse(urlString: string): {
    protocol: string;
    hostname: string;
    port: string;
    pathname: string;
    search: string;
    hash: string;
    domain: string;
    subdomain: string;
  } | null {
    try {
      const url = new URL(urlString);
      const hostnameParts = url.hostname.split('.');
      const domain = hostnameParts.slice(-2).join('.');
      const subdomain = hostnameParts.slice(0, -2).join('.');

      return {
        protocol: url.protocol.replace(':', ''),
        hostname: url.hostname,
        port: url.port,
        pathname: url.pathname,
        search: url.search,
        hash: url.hash,
        domain,
        subdomain,
      };
    } catch {
      return null;
    }
  }

  /**
   * Extract domain from URL
   */
  static extractDomain(urlString: string): string | null {
    try {
      const url = new URL(urlString);
      return url.hostname.replace(/^www\./, '');
    } catch {
      return null;
    }
  }

  /**
   * Extract protocol from URL
   */
  static extractProtocol(urlString: string): string | null {
    try {
      const url = new URL(urlString);
      return url.protocol.replace(':', '');
    } catch {
      return null;
    }
  }

  /**
   * Extract path from URL
   */
  static extractPath(urlString: string): string | null {
    try {
      const url = new URL(urlString);
      return url.pathname;
    } catch {
      return null;
    }
  }

  /**
   * Extract query parameters from URL
   */
  static extractQueryParams(urlString: string): Record<string, string> {
    try {
      const url = new URL(urlString);
      const params: Record<string, string> = {};

      url.searchParams.forEach((value, key) => {
        params[key] = value;
      });

      return params;
    } catch {
      return {};
    }
  }

  /**
   * Build URL from components
   */
  static build(components: {
    protocol?: string;
    hostname: string;
    port?: string;
    pathname?: string;
    search?: Record<string, string>;
    hash?: string;
  }): string {
    const { protocol = 'https', hostname, port, pathname = '', search, hash } = components;

    let url = `${protocol}://${hostname}`;

    if (port) {
      url += `:${port}`;
    }

    if (pathname) {
      url += pathname.startsWith('/') ? pathname : `/${pathname}`;
    }

    if (search && Object.keys(search).length > 0) {
      const searchParams = new URLSearchParams(search);
      url += `?${searchParams.toString()}`;
    }

    if (hash) {
      url += hash.startsWith('#') ? hash : `#${hash}`;
    }

    return url;
  }

  /**
   * Add query parameters to URL
   */
  static addQueryParams(urlString: string, params: Record<string, string>): string {
    try {
      const url = new URL(urlString);

      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.set(key, value);
      });

      return url.toString();
    } catch {
      return urlString;
    }
  }

  /**
   * Remove query parameters from URL
   */
  static removeQueryParams(urlString: string, paramsToRemove: string[]): string {
    try {
      const url = new URL(urlString);

      paramsToRemove.forEach(param => {
        url.searchParams.delete(param);
      });

      return url.toString();
    } catch {
      return urlString;
    }
  }

  /**
   * Normalize URL (remove www, trailing slash, sort params)
   */
  static normalize(urlString: string): string {
    try {
      const url = new URL(urlString);

      // Remove www
      let hostname = url.hostname.replace(/^www\./, '');

      // Remove trailing slash from pathname
      let pathname = url.pathname.replace(/\/$/, '') || '/';

      // Sort query parameters
      const sortedParams = Array.from(url.searchParams.entries())
        .sort((a, b) => a[0].localeCompare(b[0]));

      const search = sortedParams.length > 0
        ? '?' + sortedParams.map(([k, v]) => `${k}=${v}`).join('&')
        : '';

      return `${url.protocol}//${hostname}${pathname}${search}${url.hash}`;
    } catch {
      return urlString;
    }
  }

  /**
   * Check if URL is absolute
   */
  static isAbsolute(urlString: string): boolean {
    try {
      new URL(urlString);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if URL is relative
   */
  static isRelative(urlString: string): boolean {
    return !this.isAbsolute(urlString);
  }

  /**
   * Convert relative URL to absolute
   */
  static makeAbsolute(relativeUrl: string, baseUrl: string): string {
    try {
      const url = new URL(relativeUrl, baseUrl);
      return url.toString();
    } catch {
      return relativeUrl;
    }
  }

  /**
   * Check if two URLs are from the same domain
   */
  static isSameDomain(url1: string, url2: string): boolean {
    const domain1 = this.extractDomain(url1);
    const domain2 = this.extractDomain(url2);

    return domain1 !== null && domain2 !== null && domain1 === domain2;
  }

  /**
   * Get URL without query parameters and hash
   */
  static getCleanUrl(urlString: string): string {
    try {
      const url = new URL(urlString);
      return `${url.protocol}//${url.hostname}${url.pathname}`;
    } catch {
      return urlString;
    }
  }

  /**
   * Encode URL component
   */
  static encode(component: string): string {
    return encodeURIComponent(component);
  }

  /**
   * Decode URL component
   */
  static decode(component: string): string {
    return decodeURIComponent(component);
  }

  /**
   * Check if URL is secure (HTTPS)
   */
  static isSecure(urlString: string): boolean {
    const protocol = this.extractProtocol(urlString);
    return protocol === 'https';
  }

  /**
   * Get file extension from URL
   */
  static getFileExtension(urlString: string): string | null {
    const pathname = this.extractPath(urlString);
    if (!pathname) return null;

    const parts = pathname.split('.');
    if (parts.length < 2) return null;

    return parts[parts.length - 1].toLowerCase();
  }

  /**
   * Check if URL points to an image
   */
  static isImageUrl(urlString: string): boolean {
    const ext = this.getFileExtension(urlString);
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico'];
    return ext !== null && imageExtensions.includes(ext);
  }

  /**
   * Get URL depth (number of path segments)
   */
  static getDepth(urlString: string): number {
    const pathname = this.extractPath(urlString);
    if (!pathname || pathname === '/') return 0;

    return pathname.split('/').filter(segment => segment.length > 0).length;
  }

  /**
   * Validate URL format
   */
  static isValid(urlString: string): boolean {
    try {
      const url = new URL(urlString);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Get parent URL (remove last path segment)
   */
  static getParent(urlString: string): string | null {
    try {
      const url = new URL(urlString);
      const pathSegments = url.pathname.split('/').filter(s => s.length > 0);

      if (pathSegments.length === 0) {
        return null;
      }

      pathSegments.pop();
      url.pathname = '/' + pathSegments.join('/');

      return url.toString();
    } catch {
      return null;
    }
  }
}
