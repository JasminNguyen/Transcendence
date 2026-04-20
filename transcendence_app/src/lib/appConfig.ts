const DEV_APP_URL = "http://localhost:3000";
const PROD_APP_URL = "https://localhost:8443";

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
 * brief - determines the base URL of the application based on prod vs dev environment, prod: uses the APP_URL env variable, dev: uses DEV_APP_URL or NEXT_PUBLIC_APP_URL env variable (in that order), if the relevant env variable is not set, it falls back to hardcoded URLs (localhost:8443 for prod since we use HTTPS in prod, localhost:3000 for dev)
 * @returns 
 */
export function getAppUrl() {
  const isProduction = isProductionRuntime();
  const configuredUrl = isProduction
    ? process.env.APP_URL
    : process.env.DEV_APP_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  const fallbackUrl = isProduction ? PROD_APP_URL : DEV_APP_URL;

  return withoutTrailingSlash(configuredUrl ?? fallbackUrl);
}

/**
 * brief - determines whether to use secure cookies (cookies with the "Secure" flag that are only sent over HTTPS) based on whether the app is running in production or development, we want to use secure cookies in production for security, but in development we often run on localhost without HTTPS, and secure cookies won't be sent by the browser if we set the "Secure" flag on them in development, so we disable secure cookies in development to allow the authentication system to work properly during local development
 * @returns 
 */
export function shouldUseSecureCookies() {
  return isProductionRuntime();
}
