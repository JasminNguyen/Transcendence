# React + Next.js + Tailwind Ramp-Up

## Mental Model
- React = components + props + state. JSX is the UI syntax.
- Next.js (App Router) = routing and rendering (server vs client) around React.
- Tailwind = utility CSS classes in `className` inside JSX.

## Plain-Language Glossary
- **Component**: A reusable UI building block. Think “a function that returns a piece of the page.”
  Example: a `Button`, `Header`, or `SignUpForm`.
- **Props**: Inputs to a component. Like function arguments.
  Example: `<Button label="Save" />` passes `label` into `Button`.
- **State**: Data that changes while the user interacts with the page.
  Example: a text input value that updates as you type.
- **JSX**: HTML-like syntax inside JavaScript that describes the UI.
- **Render**: Turn components into actual HTML the browser can show.
- **Server Component**: Runs on the server. Can talk to the DB directly.
- **Client Component**: Runs in the browser. Can use React hooks and respond to clicks/typing.
- **Hook**: A React helper function like `useState` or `useEffect`.
- **Route**: A page URL (like `/registration`) that maps to a file in `src/app`.
- **API Route**: A server endpoint under `src/app/api/**/route.ts`.
- **Utility Class**: A small CSS class from Tailwind (like `p-4`, `text-sm`).

## How They Connect
- `.tsx` returns JSX → React renders it.
- Next.js decides **where** it runs:
  - Default: **Server Component** (no `"use client"`). Can access DB/server code.
  - `"use client"`: **Client Component** (browser). Can use hooks, no direct DB.
- Tailwind classes are compiled into CSS at build time.

## Core Syntax You Need
### React JSX
- Component:
  - `function Component() { return <div>...</div>; }`
- Props:
  - `function Button({ label }: { label: string })`
- State (client only):
  - `const [value, setValue] = useState("")`

### Next.js App Router
- File-based routing: `src/app/(group)/page.tsx`
- Server component by default; client if `"use client"`
- API routes in `src/app/api/**/route.ts`
- Server actions use `"use server"` (not used here yet)

### Tailwind
- Utilities: `className="p-4 text-sm bg-blue-200"`
- Responsive: `sm:`, `md:`, `lg:`
- Arbitrary values: `min-h-[calc(100vh-5rem)]`

## Where To Look In This Repo
- Server component with server data:
  - `src/app/(public)/page.tsx`
  - `src/lib/recipes/server_side/gettersRecipe.ts`
- Client components using API routes:
  - `src/app/(auth)/registration/SignUpForm.tsx`
  - `src/app/(auth)/login/LogInForm.tsx`
- Tailwind usage:
  - `src/app/(app)/recipe-input/WrappedInputForm.tsx`
  - `src/components/landing-page-sections/SignUpSection.tsx`

## Short Learning Path
1. React fundamentals (JSX, props, state, events)
2. Next.js App Router (pages, server vs client components)
3. Tailwind utilities (layout, spacing, color, typography)

## Targeted Resources
- React docs: Describing the UI, Adding Interactivity
- Next.js docs: App Router, Server and Client Components, Route Handlers
- Tailwind docs: Utility-First Fundamentals, Responsive Design, Typography

## Optional Next Step
- Convert one API-based form to a server component + server action, then compare.
