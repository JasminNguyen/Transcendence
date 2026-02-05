# Conventions for Collaborative Coding

## Coding Style Conventions
- Use the existing ESLint configuration (see `transcendence_app/package.json`) for code formatting
- Agree on a [clang-format](https://clang.llvm.org/docs/ClangFormatStyleOptions.html) style  
- Proposal: [Google style](https://github.com/kehanXue/google-style-clang-format?tab=readme-ov-file)

## Commenting Conventions
- No comments inside functions
- Each function longer than 3 lines should be documented
- Each file should be described at the top
- Agree on a comment style, e.g.:
```
 /**
  * Description of the function
  * @param param_name Description (optional)
  * @return Description (optional)
  */ 
```

## Naming Conventions
- Reference: [List of different cases](https://www.freecodecamp.org/news/snake-case-vs-camel-case-vs-pascal-case-vs-kebab-case-whats-the-difference/)
- React and Next.js do impose some rules

### What is fixed by React: 
- "Components" must be **PascalCase**, MyComponent.tsx
- Hooks must be **camelCase**, e.g. useState()
- Props should be **camelCase** as well, following JavaScript naming rules

### What is fixed by Next.js:
- File and folder names are mapped to routes case-sensitively. By convention, use **lowercase** for route segments, e.g. app/blog/page.tsx → /blog
- Dynamic routes use [param], e.g. app/bloq/[id]page.tsx → /blog/123

### What is conventional, not enforced:
- directories and utility-files: **kebab-case**
- variables and functions: **camelCase**
- classes (and components): **PascalCase**
- constants: **UPPER_SNAKE_CASE**
