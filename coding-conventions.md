# Conventions for Collaborative Coding

## Coding Style Conventions
- Use ESLint for Code correctness, safety
- Use [Prettier](https://prettier.io/docs/integrating-with-linters) for code formatting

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
- Dynamic routes use [param], e.g. app/blog/[id]/page.tsx → /blog/123

### What is conventional, not enforced:
- directories and utility-files: **kebab-case** (apply also for subfolder of dir /components)
- variables and functions: **camelCase**
- classes (and components): **PascalCase** (not subfolders of dir /components!)
- constants: **UPPER_SNAKE_CASE**
