const DEV_APP_URL = "http://localhost:3000";

function withoutTrailingSlash(url: string) {
  return url.replace(/\/+$/, "");
}

/**
 * brief - determines whether the app is running in a production runtime environment by checking the NODE_ENV environment variable, this is used to conditionally configure certain aspects of the app (like cookie security and base URLs) based on whether we're in production or development
 * @returns
 */
export function isProductionRuntime() {
  return process.env.NODE_ENV === "production";
}

/**
 * brief - determines the base URL of the application based on prod vs dev environment.
 * In production, APP_URL must be set — we throw otherwise, because silently falling back
 * to a hardcoded localhost value would ship broken links (e.g. in verification emails) to
 * real remote users without any warning. In dev, we fall back to DEV_APP_URL or
 * NEXT_PUBLIC_APP_URL, and finally to http://localhost:3000 if neither is set.
 * @returns
 */
export function getAppUrl() {
  if (isProductionRuntime()) {
    const configuredUrl = process.env.APP_URL;
    if (!configuredUrl) {
      throw new Error(
        "APP_URL is required in production. Set it to the public URL of the app (e.g. https://your-domain.com)."
      );
    }
    return withoutTrailingSlash(configuredUrl);
  }
  const configuredUrl = process.env.DEV_APP_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  return withoutTrailingSlash(configuredUrl ?? DEV_APP_URL);
}

/**
 * brief - determines whether to use secure cookies (cookies with the "Secure" flag that are only sent over HTTPS) based on whether the app is running in production or development, we want to use secure cookies in production for security, but in development we often run on localhost without HTTPS, and secure cookies won't be sent by the browser if we set the "Secure" flag on them in development, so we disable secure cookies in development to allow the authentication system to work properly during local development
 * @returns
 */
export function shouldUseSecureCookies() {
  return isProductionRuntime();
}
