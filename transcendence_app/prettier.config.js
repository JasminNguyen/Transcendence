/**
 * Prettier configuration
 * ----------------------
 * This file defines the ONE canonical formatting style
 * for the entire project.
 *
 * All developers, editors, CI, and scripts must use this.
 */
export default {
  semi: true,              // Always use semicolons
  singleQuote: true,       // 'string' instead of "string"
  trailingComma: 'es5',    // Trailing commas where valid in ES5
  printWidth: 80,          // Max line length before wrapping
  tabWidth: 2,             // 2 spaces per indent (JS convention)
};

