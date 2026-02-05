# Conventions for Collaborative Coding

## Coding Style Conventions
- Agree on a [clang-format](https://clang.llvm.org/docs/ClangFormatStyleOptions.html) style  
- Proposal: [Google style](https://github.com/kehanXue/google-style-clang-format?tab=readme-ov-file)

## Commenting Conventions
- No comments inside functions
- Each function longer than 3 lines should be documented
- Each file should be described at the top
- Agree on a comment style, e.g.:
``
> /**
>    \* @brief Description of the function
>    \* @param param_name Description (optional)
>    \* @return Description (optional)
>    \*/ 
``

## Naming Conventions
- Reference: [List of different cases](https://www.freecodecamp.org/news/snake-case-vs-camel-case-vs-pascal-case-vs-kebab-case-whats-the-difference/)
- React and Next.js do impose some rules

### What is fixed by React: 
- "Components" must be **PascalCase**, MyComponent.jsx
- Hooks must be **camelCase**, e. g. useState()
- Props should be **camelCase** as well, following JavaScript naming rules

### What is fixed by Next.js:
- Files and folders must be **lowercase**, e. g. pages/blog.tsx → /blog
- Dynamic routes use [param], e. g. pages/blog/[id].tsx → /blog/123

### What is conventional, not enforced:
- directories and utility-files: **kebab-case**
- variables and functions: **camelCase**
- classes (and components): **PascalCase**
- constants: **UPPER_SNAKE_CASE**
