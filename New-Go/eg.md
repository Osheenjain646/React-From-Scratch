# React Hooks — Industry-Focused Notes (What, Why, When & How)

> **Goal:** Learn the React Hooks you will actually meet in professional codebases: what each hook does, why it exists, when to use it, how it works, how to write it correctly, and which mistakes to avoid.
>
> **API baseline:** Current React documentation (checked on **30 December 2026**). Most examples use JavaScript + JSX and work in modern React function components. React 19-era Action/form hooks are marked separately so you can distinguish them from the everyday fundamentals.

---

## 0. First understand what a Hook is

A **Hook** is a special React function that lets a function component use React features such as state, context, refs, effects, and rendering optimizations.

Examples:

```jsx
import { useState, useEffect } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    document.title = `Count: ${count}`;
  }, [count]);

  return <button onClick={() => setCount(c => c + 1)}>{count}</button>;
}
```

Here:

- `useState` gives the component memory (`count`).
- `useEffect` synchronizes something outside React (the browser tab title) with the current React state.

### Why were Hooks introduced?

Before Hooks, stateful logic was commonly written in class components using `this.state`, lifecycle methods such as `componentDidMount`, and methods bound to `this`. Hooks let function components use state and lifecycle-like synchronization without classes. They also make it easier to extract reusable stateful logic into **custom Hooks**.

### Important mental model: render is a snapshot

A function component runs again when React renders it. Each render receives a snapshot of props and state. Event handlers created during that render close over that particular snapshot.

```jsx
function Counter() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
    console.log(count); // Old value from this render, not the next value
  }

  return <button onClick={handleClick}>{count}</button>;
}
```

Calling a setter schedules an update. It does **not** mutate the `count` variable in the already-running function. React renders again with the next state and then updates the UI.

### The Rules of Hooks — non-negotiable

1. **Call Hooks at the top level.** Do not call them inside `if`, loops, nested functions, event handlers, or after a conditional return.
2. **Call Hooks only from React functions.** That means a function component or a custom Hook. Do not call Hooks from a normal utility function or a class component.
3. **Custom Hook names start with `use`.** For example, `useAuth`, `useDebounce`, `useWindowWidth`.
4. Keep Hook calls in the same order on every render. React relies on that order to associate Hook state with the correct call.

✅ Correct:

```jsx
function Profile({ userId }) {
  const [user, setUser] = useState(null);

  if (!userId) {
    return <p>No user selected</p>;
  }

  return <p>{user?.name}</p>;
}
```

❌ Incorrect:

```jsx
function Profile({ userId }) {
  if (userId) {
    const [user, setUser] = useState(null); // Hook is conditional
  }
  return null;
}
```

**Why does this rule exist?** React needs Hook calls to happen in a predictable order. If a Hook is skipped in one render, React can associate later Hook state with the wrong call.

---

# Part A — Core Hooks (master these first)

## 1. `useState` — local component state

### What is it?

`useState` adds a state variable to a function component. State is data that a component remembers between renders and that can change over time.

### Why do we need it?

A normal local variable does not persist as component state and changing it does not tell React to update the UI. `useState` gives React-managed memory and a setter that schedules a re-render.

### When should you use it?

Use it for values that:

- Change because of user interaction: input text, selected tab, modal visibility.
- Affect what the component displays: cart quantity, active filter, expanded row.
- Need to be remembered across renders.

Do **not** put every variable into state. Values that can be calculated from existing props/state should usually be calculated during rendering.

### How does it work?

```jsx
const [state, setState] = useState(initialValue);
```

- `state`: current value for this render.
- `setState`: asks React to use a new value and render again if needed.
- `initialValue`: used to initialize state; it is not reapplied on every render.

### Example 1: counter

```jsx
import { useState } from "react";

export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <section>
      <h2>Count: {count}</h2>
      <button onClick={() => setCount(count + 1)}>Increase</button>
      <button onClick={() => setCount(count - 1)}>Decrease</button>
      <button onClick={() => setCount(0)}>Reset</button>
    </section>
  );
}
```

### Example 2: functional updater — important in real code

When the next value depends on the previous value, use the updater form:

```jsx
setCount(previousCount => previousCount + 1);
```

Why? State values are render snapshots. Several updates made during the same event can otherwise read the same old value.

```jsx
function Counter() {
  const [count, setCount] = useState(0);

  function increaseThreeTimes() {
    // All three expressions read the same `count` snapshot.
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  }

  function increaseThreeTimesCorrectly() {
    // React queues these updater functions and applies them in order.
    setCount(c => c + 1);
    setCount(c => c + 1);
    setCount(c => c + 1);
  }

  return (
    <>
      <p>{count}</p>
      <button onClick={increaseThreeTimes}>Snapshot update (+1)</button>
      <button onClick={increaseThreeTimesCorrectly}>Queued update (+3)</button>
    </>
  );
}
```

### Example 3: updating objects and arrays

Treat state objects and arrays as **immutable**. Create a new object/array rather than mutating the old one.

```jsx
function UserForm() {
  const [user, setUser] = useState({ name: "Aarav", city: "Delhi" });

  function updateCity(event) {
    setUser(previousUser => ({
      ...previousUser,
      city: event.target.value
    }));
  }

  return (
    <label>
      City:
      <input value={user.city} onChange={updateCity} />
    </label>
  );
}
```

Array example:

```jsx
const [todos, setTodos] = useState([]);

function addTodo(text) {
  setTodos(previous => [
    ...previous,
    { id: crypto.randomUUID(), text, completed: false }
  ]);
}

function removeTodo(id) {
  setTodos(previous => previous.filter(todo => todo.id !== id));
}
```

### Lazy initialization

If calculating the initial state is expensive, pass a function. React calls it to calculate the initial value:

```jsx
const [settings, setSettings] = useState(() => {
  const saved = localStorage.getItem("settings");
  return saved ? JSON.parse(saved) : { theme: "light" };
});
```

This initializer must be pure. In development Strict Mode, React may call it twice to detect accidental side effects. For browser-only code in an SSR application, do not access `localStorage` during server rendering; initialize safely and read it on the client in an Effect or use an appropriate client-only strategy.

### Common questions

- **Does calling `setState` immediately change the variable?** No. It schedules a render; the current function still sees its old snapshot.
- **Does every setter call cause a separate render?** React batches many updates, including updates in the same event, so they can be processed together.
- **Can state hold an object, array, string, boolean, or function?** Yes. A function passed as the initial argument is treated as an initializer; to store a function as the value, wrap it: `useState(() => someFunction)`.
- **Why does React sometimes skip a render?** If the next state is `Object.is`-equal to the current state, React can skip the update.
- **Should I use one state object for everything?** Not automatically. Split unrelated state when it makes updates and dependencies easier to understand. Use one object when the values form one coherent unit.

### Industry tip

For server data (products, profile, orders), a data-fetching/cache library or framework mechanism is often better than manually maintaining every loading/cache/refetch detail with `useState` + `useEffect`. `useState` is still excellent for local UI state.

---

## 2. `useEffect` — synchronize with external systems

### What is it?

`useEffect` lets a component synchronize with something **outside React** after React commits a render. Examples include network connections, browser APIs, subscriptions, timers, analytics integrations, and non-React widgets.

### Why do we need it?

React rendering should describe UI from props and state. Sometimes the outside world must be updated to match that UI—for example, a WebSocket must connect to the currently selected room. `useEffect` is the synchronization mechanism for that work.

### The syntax

```jsx
useEffect(() => {
  // Setup / synchronization work

  return () => {
    // Cleanup work (optional)
  };
}, [dependencies]);
```

### When does it run?

- **No dependency array:** after every committed render.
- **Empty array `[]`:** after the initial mount, with cleanup when the component is removed. In development Strict Mode, React performs an extra setup → cleanup → setup cycle to test cleanup logic.
- **Dependency array `[a, b]`:** after the initial mount and again when a dependency changes (compared using `Object.is`). Before re-running the Effect, React runs the previous cleanup. It also runs cleanup when the component is removed.

Think of the Effect as a process that starts synchronization and later stops it—not merely as “code that runs once.”

### Example 1: browser event listener

```jsx
import { useEffect, useState } from "react";

function OnlineStatus() {
  // Use a stable initial value for server rendering, then read browser state.
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    function handleOnline() {
      setIsOnline(true);
    }

    function handleOffline() {
      setIsOnline(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return <p>{isOnline ? "Online" : "Offline"}</p>;
}
```

For an SSR app, initialize safely because `navigator` does not exist on the server. A production-ready external browser subscription can use `useSyncExternalStore` (covered later).

### Example 2: fetch data with cleanup

```jsx
import { useEffect, useState } from "react";

function UserDetails({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUser() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/users/${userId}`, {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`Request failed: ${response.status}`);
        }

        const data = await response.json();
        setUser(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadUser();

    return () => controller.abort();
  }, [userId]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p role="alert">{error}</p>;
  if (!user) return <p>User not found.</p>;

  return <h2>{user.name}</h2>;
}
```

**What does cleanup achieve here?** If `userId` changes or the component unmounts before the request completes, the previous request is aborted so it does not needlessly continue and update stale UI.

> **Production note:** This example teaches the Effect lifecycle. In applications using Next.js, React Router data APIs, TanStack Query, SWR, or another server-state solution, prefer the relevant data-fetching mechanism where appropriate. These tools can handle caching, deduplication, retries, revalidation, and loading states more comprehensively.

### Example 3: timer with cleanup

```jsx
function Stopwatch() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timerId = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, []);

  return <p>{seconds}s</p>;
}
```

Notice the functional updater `s => s + 1`. It lets the interval use the latest queued state without making `seconds` an Effect dependency.

### The most important question: when should you NOT use `useEffect`?

Do not use an Effect just to calculate data from existing props/state or to respond to a user event.

❌ Unnecessary derived state:

```jsx
const [firstName, setFirstName] = useState("Aarav");
const [lastName, setLastName] = useState("Sharma");
const [fullName, setFullName] = useState("");

useEffect(() => {
  setFullName(`${firstName} ${lastName}`);
}, [firstName, lastName]);
```

✅ Calculate during render:

```jsx
const fullName = `${firstName} ${lastName}`;
```

❌ Event-specific logic hidden in an Effect:

```jsx
useEffect(() => {
  if (productAdded) {
    showToast("Added to cart");
  }
}, [productAdded]);
```

✅ Put the action in the event handler that caused it:

```jsx
function handleAddToCart() {
  addToCart(product);
  showToast("Added to cart");
}
```

### Dependency array — what belongs in it?

Include every **reactive value** used by the Effect: props, state, and variables/functions declared in the component body. The React Hooks linter checks this. Do not remove dependencies just to force an Effect to run less often; instead, restructure the code so it expresses the intended synchronization.

### Common mistakes

- Forgetting cleanup for timers, listeners, sockets, observers, or subscriptions.
- Suppressing dependency warnings rather than fixing the underlying dependency design.
- Creating a new object/function every render and putting it in dependencies unnecessarily.
- Assuming `[]` guarantees exactly one call in every environment.
- Using Effects to copy props into state or calculate values that can be derived during render.
- Making the Effect callback itself `async`. An Effect callback must return either nothing or a cleanup function, not a Promise. Define and call an inner async function instead.

### Industry tip

Always ask: **“What external system am I synchronizing with?”** If you cannot name one, you probably do not need an Effect.

---

## 3. `useContext` — read shared values without prop drilling

### What is it?

`useContext` reads a value from the closest matching Context Provider above the component and subscribes the component to changes in that value.

### Why do we need it?

Suppose `App → Layout → Sidebar → UserMenu` all need the logged-in user. Passing the user through every intermediate component creates **prop drilling**. Context lets a parent provide a value to a distant descendant directly.

### When should you use it?

Good examples:

- Theme (light/dark mode)
- Current authenticated user/session information
- Locale/language
- App-wide feature configuration
- A state/action pair shared by a specific component subtree

Avoid putting every changing value into one giant context. Context is a transport mechanism, not automatically a complete replacement for a state-management or server-state library.

### How to create and consume Context

```jsx
import { createContext, useContext, useState } from "react";

const ThemeContext = createContext("light");

function ThemeButton() {
  const theme = useContext(ThemeContext);
  return <button className={`button ${theme}`}>Current theme: {theme}</button>;
}

export default function App() {
  const [theme, setTheme] = useState("light");

  return (
    <ThemeContext.Provider value={theme}>
      <ThemeButton />
      <button onClick={() => setTheme(t => t === "light" ? "dark" : "light")}>
        Toggle theme
      </button>
    </ThemeContext.Provider>
  );
}
```

### Industry pattern: context + custom Hook

```jsx
// auth-context.jsx
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  function login(userData) {
    setUser(userData);
  }

  function logout() {
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
```

Usage:

```jsx
import { useAuth } from "./auth-context";

function ProfileMenu() {
  const { user, logout } = useAuth();

  if (!user) return <p>Please log in</p>;
  return <button onClick={logout}>Log out {user.name}</button>;
}
```

Wrap the relevant application subtree with `<AuthProvider>`.

### Does every consumer re-render when Context changes?

Consumers subscribed to that Context receive the updated value when the provider value changes. React compares the previous and next value using `Object.is`. A new object literal such as `value={{ user, login, logout }}` is a new identity on each provider render, which can cause consumers to update. Split contexts by responsibility and consider stable values/other optimization only when profiling shows a real issue.

### Context vs props vs Redux/Zustand

- **Props:** best when data flows through a small/clear component relationship.
- **Context:** best for values needed across a subtree, such as theme or auth context.
- **Redux/Zustand:** useful when application state has broader update patterns, complex transitions, devtools needs, selectors, or many independent consumers.
- **Server-state tools:** best for remote data lifecycle (cache, refetch, invalidation), which is different from local UI state.

---

## 4. `useRef` — hold a value without causing a re-render

### What is it?

`useRef(initialValue)` returns a stable object with a mutable `.current` property.

### Why do we need it?

Sometimes a component needs to remember something, but changing it should not update the UI. A ref preserves a value between renders without asking React to re-render when `.current` changes.

### When should you use it?

- Accessing a DOM element (focus an input, scroll to an element).
- Storing timer IDs, browser objects, or external library instances.
- Keeping a mutable value that is not itself part of the rendered UI.
- Comparing with a previous value in carefully designed patterns.

### Example 1: focus an input

```jsx
import { useRef } from "react";

function SearchBox() {
  const inputRef = useRef(null);

  function focusInput() {
    inputRef.current?.focus();
  }

  return (
    <>
      <input ref={inputRef} placeholder="Search products" />
      <button onClick={focusInput}>Focus search</button>
    </>
  );
}
```

React assigns the DOM element to `inputRef.current` after it is mounted. When it is removed, React resets the DOM ref to `null`.

### Example 2: keep a timer ID

```jsx
import { useEffect, useRef, useState } from "react";

function Timer() {
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef(null);

  function start() {
    if (intervalRef.current !== null) return;

    intervalRef.current = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);
  }

  function stop() {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
  }

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  return (
    <>
      <p>{seconds}s</p>
      <button onClick={start}>Start</button>
      <button onClick={stop}>Stop</button>
    </>
  );
}
```

The cleanup Effect clears any active interval when the component unmounts.

### `useRef` vs `useState`

| Question | `useState` | `useRef` |
|---|---|---|
| Persists between renders? | Yes | Yes |
| Does updating it request a re-render? | Yes | No |
| Best for displayed UI data? | Yes | Usually no |
| Common use | Input value, modal state | DOM node, timer ID |

### Important caveat

Do not read or write `ref.current` during rendering for ordinary application logic. Read/write it in event handlers, Effects, or other appropriate lifecycle-safe code. Updating a ref will not automatically update the UI.

---

## 5. `useReducer` — state with centralized update logic

### What is it?

`useReducer` is a state Hook where you describe updates through a **reducer function**. Instead of calling multiple setters, you dispatch an action. React passes the current state and action to the reducer, which returns the next state.

### Why do we need it?

As state becomes more complex, update logic can become scattered across many event handlers. A reducer centralizes the transitions in one predictable function.

### When should you use it?

- Multiple related state fields change together.
- Many actions update the same state.
- The next state depends on the previous state and the action type/payload.
- You want transitions to be easy to test independently.

For a simple boolean or counter, `useState` is usually simpler.

### Core syntax

```jsx
const [state, dispatch] = useReducer(reducer, initialState);
```

- `state`: current reducer state.
- `dispatch(action)`: sends an action to the reducer.
- `reducer(state, action)`: pure function that returns the next state.

### Example: shopping cart

```jsx
import { useReducer } from "react";

const initialCart = {
  items: [],
  coupon: null
};

function cartReducer(state, action) {
  switch (action.type) {
    case "ADD_ITEM": {
      const product = action.payload;
      const existing = state.items.find(item => item.id === product.id);

      if (existing) {
        return {
          ...state,
          items: state.items.map(item =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        };
      }

      return {
        ...state,
        items: [...state.items, { ...product, quantity: 1 }]
      };
    }

    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter(item => item.id !== action.payload.id)
      };

    case "CHANGE_QUANTITY":
      return {
        ...state,
        items: state.items.map(item =>
          item.id === action.payload.id
            ? { ...item, quantity: Math.max(1, action.payload.quantity) }
            : item
        )
      };

    case "APPLY_COUPON":
      return { ...state, coupon: action.payload.code };

    case "CLEAR_CART":
      return initialCart;

    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

export default function Cart() {
  const [cart, dispatch] = useReducer(cartReducer, initialCart);

  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section>
      <h2>Cart ({totalItems})</h2>

      <button
        onClick={() => dispatch({
          type: "ADD_ITEM",
          payload: { id: "p1", name: "Keyboard", price: 1500 }
        })}
      >
        Add keyboard
      </button>

      <button onClick={() => dispatch({ type: "CLEAR_CART" })}>
        Clear cart
      </button>

      {cart.items.map(item => (
        <div key={item.id}>
          {item.name} × {item.quantity}
          <button
            onClick={() => dispatch({
              type: "CHANGE_QUANTITY",
              payload: { id: item.id, quantity: item.quantity + 1 }
            })}
          >
            +
          </button>
          <button
            onClick={() => dispatch({
              type: "REMOVE_ITEM",
              payload: { id: item.id }
            })}
          >
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}
```

### What is an action and what is `payload`?

An **action** is an object describing what happened. By convention, it often has:

```jsx
{ type: "ADD_ITEM", payload: product }
```

- `type` identifies the event/operation.
- `payload` carries the data needed for that operation.

`payload` is a naming convention, not a special JavaScript or React keyword. You could name the field differently, but `payload` is common in Redux and reducer patterns.

### Rules for reducers

- Keep the reducer pure: same inputs should produce the same output.
- Do not mutate the existing state.
- Do not perform API calls, timers, random generation, or DOM operations inside the reducer.
- Return a new state object for a change.

### `useState` vs `useReducer`

Use `useState` when state and updates are straightforward. Use `useReducer` when the update logic is complex, has multiple action types, or is easier to understand as explicit transitions.

---

# Part B — Performance & Rendering Hooks

## 6. `useMemo` — cache a calculated value

### What is it?

`useMemo` caches the **result of a calculation** between renders, until one of its dependencies changes.

```jsx
const cachedValue = useMemo(() => calculateSomething(a, b), [a, b]);
```

### Why do we need it?

A component may re-render because unrelated state changed. If it also repeats an expensive calculation—such as filtering/sorting a very large list—memoization can avoid repeating that calculation when its inputs have not changed.

### When should you use it?

Use it when:

- A calculation is measurably expensive.
- A stable object/value identity is needed by a memoized child or another optimization.
- Profiling shows repeated work is causing a real problem.

Do not use it for every variable. A simple expression such as `const total = price * quantity` does not need memoization.

### Example: filter products

```jsx
import { useMemo, useState } from "react";

function ProductList({ products }) {
  const [query, setQuery] = useState("");
  const [sortByPrice, setSortByPrice] = useState(false);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = products.filter(product =>
      product.name.toLowerCase().includes(normalizedQuery)
    );

    return sortByPrice
      ? [...filtered].sort((a, b) => a.price - b.price)
      : filtered;
  }, [products, query, sortByPrice]);

  return (
    <>
      <input
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search products"
      />

      <button onClick={() => setSortByPrice(value => !value)}>
        Toggle price sorting
      </button>

      {visibleProducts.map(product => (
        <p key={product.id}>{product.name} — ₹{product.price}</p>
      ))}
    </>
  );
}
```

### Important details

- The first argument is a calculation function; React calls it during render when needed.
- The dependency array must include all reactive values used by the calculation.
- React compares dependencies using `Object.is`.
- The calculation must be pure.
- `useMemo` is a performance optimization, not a correctness guarantee. Your code should still work if React recalculates the value.

### What about React Compiler?

Modern React documentation notes that **React Compiler can automatically memoize values and functions**, reducing the need for manually writing `useMemo` and `useCallback`. Learn what these Hooks do, but in a compiler-enabled project follow the project's compiler setup and guidance rather than adding memoization everywhere.

---

## 7. `useCallback` — cache a function definition

### What is it?

`useCallback` caches a function identity between renders until one of its dependencies changes.

```jsx
const cachedFunction = useCallback(() => doSomething(a), [a]);
```

### Why do we need it?

In JavaScript, a function declared inside a component is created again on each render. That is normally fine. But if the function is passed to a memoized child or is itself a dependency of another Hook, a new identity can trigger avoidable work. `useCallback` can preserve that identity when dependencies have not changed.

### When should you use it?

- Passing callbacks to a child optimized with `memo`.
- Using a function as a dependency where stable identity is important.
- Profiling shows function identity is causing unnecessary work.

### Example: callback passed to a memoized child

```jsx
import { memo, useCallback, useState } from "react";

const AddButton = memo(function AddButton({ onAdd }) {
  console.log("AddButton rendered");
  return <button onClick={onAdd}>Add one</button>;
});

function Counter() {
  const [count, setCount] = useState(0);
  const [theme, setTheme] = useState("light");

  const handleAdd = useCallback(() => {
    setCount(current => current + 1);
  }, []);

  return (
    <div className={theme}>
      <p>{count}</p>
      <AddButton onAdd={handleAdd} />
      <button onClick={() => setTheme(t => t === "light" ? "dark" : "light")}>
        Toggle theme
      </button>
    </div>
  );
}
```

Because `handleAdd` has a stable identity, the theme update does not by itself give `AddButton` a new callback prop. The child can skip rendering when its other props also remain equal.

### `useCallback` vs `useMemo`

| Hook | What it caches | Typical purpose |
|---|---|---|
| `useMemo` | A calculated value | Avoid repeating an expensive calculation |
| `useCallback` | A function definition/identity | Keep a callback stable for optimized consumers |

Conceptually, `useCallback(fn, deps)` is similar to `useMemo(() => fn, deps)`.

### Common mistake

Do not wrap every event handler in `useCallback` automatically. Memoization has complexity and a purpose only when identity stability avoids some actual work or satisfies a dependency requirement. React Compiler may also handle much of this automatically.

---

## 8. `useTransition` — mark non-urgent updates

### What is it?

`useTransition` lets you mark state updates as **Transitions**. A Transition update is non-urgent: React can work on it in the background and keep urgent interactions responsive.

### Why do we need it?

Imagine a search box that updates a very large result list. The text input should respond immediately, while the expensive result UI can be lower priority. Without prioritization, a heavy render may make typing feel laggy.

### When should you use it?

- Switching between heavy tabs/panels.
- Updating a large visualization or result area.
- Navigations or UI updates that can be interrupted by more urgent interactions.

Do not use it for every state update. Typing into the controlled input itself should normally remain urgent.

### Example: urgent input + non-urgent results

```jsx
import { useState, useTransition } from "react";

function SearchPage({ products }) {
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleChange(event) {
    const nextQuery = event.target.value;

    // Urgent: keep the input responsive.
    setQuery(nextQuery);

    // Non-urgent: update the heavy result area.
    startTransition(() => {
      setAppliedQuery(nextQuery);
    });
  }

  const results = products.filter(product =>
    product.name.toLowerCase().includes(appliedQuery.toLowerCase())
  );

  return (
    <>
      <input value={query} onChange={handleChange} />
      {isPending && <span>Updating results…</span>}
      <ul>
        {results.map(product => <li key={product.id}>{product.name}</li>)}
      </ul>
    </>
  );
}
```

### What does `isPending` mean?

It tells you whether a Transition is currently pending. It is useful for showing subtle pending UI, such as a spinner or dimmed results.

### Important distinction

A Transition changes the **priority** of a React state update. It does not make the underlying JavaScript calculation magically faster, and it is not a replacement for debouncing, pagination, virtualization, or server-side search.

---

## 9. `useDeferredValue` — defer a value used by non-critical UI

### What is it?

`useDeferredValue(value)` returns a deferred version of a value. During an update, React can first render using the previous value and then attempt a background render using the new value.

### Why do we need it?

It is useful when a value changes quickly (for example, every keystroke), but a part of the UI that consumes it is expensive to render. The urgent UI can update first while the expensive section catches up.

### Example: keep input responsive while results catch up

```jsx
import { memo, useDeferredValue, useMemo, useState } from "react";

const Results = memo(function Results({ products, query }) {
  const filtered = useMemo(() => {
    const normalized = query.toLowerCase();
    return products.filter(product =>
      product.name.toLowerCase().includes(normalized)
    );
  }, [products, query]);

  return (
    <ul>
      {filtered.map(product => <li key={product.id}>{product.name}</li>)}
    </ul>
  );
});

function ProductSearch({ products }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  return (
    <>
      <input value={query} onChange={event => setQuery(event.target.value)} />
      <div style={{ opacity: isStale ? 0.5 : 1 }}>
        <Results products={products} query={deferredQuery} />
      </div>
    </>
  );
}
```

### `useTransition` vs `useDeferredValue`

- **`useTransition`:** you control which state update is marked non-urgent.
- **`useDeferredValue`:** you already have a value and want a lower-priority, deferred version of it.

### Important: is it debounce?

No. Debouncing waits for a specified time of inactivity (usually with a timer). `useDeferredValue` is based on React's rendering priority; it does not guarantee a fixed delay and does not by itself reduce the number of network requests.

---

# Part C — Modern React & Specialized Hooks

## 10. `useId` — accessibility IDs

### What is it?

`useId` generates a unique ID string associated with a component's Hook call. It is mainly for associating accessible form controls and descriptions.

### Example

```jsx
import { useId } from "react";

function PasswordField() {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div>
      <label htmlFor={id}>Password</label>
      <input id={id} type="password" aria-describedby={hintId} />
      <small id={hintId}>Use at least 12 characters.</small>
    </div>
  );
}
```

### When should you use it?

Use it when a reusable component needs stable unique IDs for `htmlFor`, `id`, `aria-describedby`, and similar accessibility relationships.

### When should you NOT use it?

Do not use `useId` to generate list keys. List keys should come from stable data identity, such as `user.id` or `product.id`.

---

## 11. `useActionState` — state and pending status for an Action

<badge>React 19-era forms/actions</badge>

### What is it?

`useActionState` manages the result/state of an Action function. It returns the current action state, a dispatcher to call the Action, and a pending flag.

```jsx
const [state, formAction, isPending] = useActionState(action, initialState);
```

### Why and when?

It is useful for form submissions where the action returns information such as validation errors, success messages, or updated data, and the UI needs to know whether submission is pending.

### Example: validate a sign-up form

```jsx
import { useActionState } from "react";

async function registerAction(previousState, formData) {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email.includes("@")) {
    return { error: "Enter a valid email address", success: false };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters", success: false };
  }

  // Replace this with a real API/server action.
  await new Promise(resolve => setTimeout(resolve, 500));
  return { error: null, success: true };
}

function RegisterForm() {
  const [state, formAction, isPending] = useActionState(registerAction, {
    error: null,
    success: false
  });

  return (
    <form action={formAction}>
      <label>
        Email
        <input name="email" type="email" required />
      </label>

      <label>
        Password
        <input name="password" type="password" required />
      </label>

      <button disabled={isPending}>
        {isPending ? "Creating account…" : "Create account"}
      </button>

      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p>Account created.</p>}
    </form>
  );
}
```

The Action receives the previous state first and, when used as a form action, the `FormData` next. In a real application, validation and persistence must also be enforced on the server; client-side validation is not a security boundary.

---

## 12. `useOptimistic` — show an optimistic UI update

<badge>React 19-era Actions</badge>

### What is it?

`useOptimistic` lets the UI show an expected result immediately while an Action is still running. If the server later confirms the change, the real state catches up. If the Action fails and the real state was not updated, the temporary optimistic value is removed.

### Why do we need it?

Users should not always have to wait for a round trip before seeing a likely result. Examples include liking a post, adding a comment, or changing a quantity.

### Example: optimistic like button

```jsx
import { useOptimistic, useState, useTransition } from "react";

function LikeButton({ initialLiked, postId }) {
  const [liked, setLiked] = useState(initialLiked);
  const [optimisticLiked, setOptimisticLiked] = useOptimistic(liked);
  const [isPending, startTransition] = useTransition();

  function handleLike() {
    startTransition(async () => {
      const nextLiked = !liked;
      setOptimisticLiked(nextLiked);

      try {
        const response = await fetch(`/api/posts/${postId}/like`, {
          method: "POST"
        });

        if (!response.ok) throw new Error("Could not update like");

        // In a real app, use the server's confirmed response.
        setLiked(nextLiked);
      } catch (error) {
        // Do not update the real state; optimistic UI rolls back when Action ends.
        console.error(error);
      }
    });
  }

  return (
    <button onClick={handleLike} disabled={isPending} aria-pressed={optimisticLiked}>
      {optimisticLiked ? "♥ Liked" : "♡ Like"}
    </button>
  );
}
```

### Key points

- Call the optimistic setter during an Action/Transition.
- The optimistic value is temporary; your real state/props should eventually reflect server-confirmed data.
- Handle failures and show an error message where appropriate.
- Optimistic UI is not a replacement for server validation or persistence.

---

## 13. `useFormStatus` — read the status of a parent form

<badge>React DOM Hook</badge>

### What is it?

`useFormStatus` (imported from **`react-dom`**, not `react`) provides status information about the nearest parent form submission, including `pending`.

### When should you use it?

Use it inside a child component rendered within a form when the child needs to disable itself or show a loading state while that form is submitting.

```jsx
// In a Next.js-style setup, this file is a Client Component.
"use client";

import { useFormStatus } from "react-dom";
import { saveProfile } from "./actions"; // Server Action exported from a server-only module.

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending}>
      {pending ? "Saving…" : "Save"}
    </button>
  );
}

function ProfileForm() {
  return (
    <form action={saveProfile}>
      <input name="displayName" required />
      <SubmitButton />
    </form>
  );
}
```

**Important:** `SubmitButton` must be a descendant inside the form. Calling `useFormStatus` in the same component that creates the `<form>` does not read that form's status because the Hook reads the nearest parent form.

The imported `saveProfile` is a framework-specific Server Action. Its module should define/export the action using the framework's required server directive. In a client-only React app, use a supported Action setup or regular submit handler/API flow instead.

---

## 14. `useSyncExternalStore` — subscribe to an external store

### What is it?

`useSyncExternalStore` lets a component safely subscribe to a store whose state exists outside React.

```jsx
const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?);
```

### Why do we need it?

Some state is maintained outside React—for example, a third-party store, browser API, or existing non-React system. React needs a consistent way to read its snapshot and subscribe to changes.

### When should you use it?

Use it mainly when integrating with an external store or mutable browser API. For ordinary component state, prefer `useState` or `useReducer`.

### Example: a tiny external store

```jsx
import { useSyncExternalStore } from "react";

const store = (() => {
  let count = 0;
  const listeners = new Set();

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function getSnapshot() {
    return count;
  }

  function increment() {
    count += 1;
    listeners.forEach(listener => listener());
  }

  return { subscribe, getSnapshot, increment };
})();

function ExternalCounter() {
  const count = useSyncExternalStore(store.subscribe, store.getSnapshot);

  return (
    <>
      <p>External count: {count}</p>
      <button onClick={store.increment}>Increment external store</button>
    </>
  );
}
```

### What are `subscribe` and `getSnapshot`?

- `subscribe(callback)` registers a listener and returns an unsubscribe function.
- `getSnapshot()` returns the current immutable snapshot. It should return the same value/object identity while the store has not changed; do not create a brand-new object on every call.
- `getServerSnapshot()` can provide the server/hydration snapshot when server rendering is involved.

Most application developers will consume this through a state library rather than writing it directly.

---

## 15. `useEffectEvent` — read latest values from Effect logic without re-synchronizing

### What is it?

`useEffectEvent` creates an Effect Event: a function that can read the latest committed props/state when called from Effect logic, without making those values re-trigger the Effect.

### Why and when?

It helps when an Effect must synchronize based on one value (such as `roomId`), but an event fired by that external connection needs to read another latest value (such as the current theme or mute setting) without reconnecting whenever that second value changes.

```jsx
import { useEffect, useEffectEvent } from "react";

function ChatRoom({ roomId, theme, muted }) {
  const onConnected = useEffectEvent(() => {
    if (!muted) {
      showNotification("Connected!", { theme });
    }
  });

  useEffect(() => {
    const connection = createConnection(roomId);
    connection.on("connected", onConnected);
    connection.connect();

    return () => connection.disconnect();
  }, [roomId]);

  return <p>Connected to {roomId}</p>;
}
```

`createConnection` and `showNotification` are illustrative functions supplied by the application.

### Critical warning

Do not use `useEffectEvent` to hide a real dependency or to avoid re-running an Effect that genuinely needs to synchronize when a value changes. It is for non-reactive event logic called from an Effect—not a general replacement for `useCallback` or a way to silence the dependency linter.

---

# Part D — Less Common but Useful Hooks

## 16. `useLayoutEffect` — measure/update layout before paint

### What is it?

`useLayoutEffect` is similar to `useEffect`, but it runs after React updates the DOM and **before the browser repaints**. This allows layout measurement and a synchronous correction before the user sees the frame.

### When should you use it?

Rarely—when you must measure a DOM element and use that measurement to position/size something without a visible flicker. For example, placing a tooltip relative to a button.

```jsx
import { useLayoutEffect, useRef, useState } from "react";

function Tooltip({ children }) {
  const ref = useRef(null);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const rect = ref.current.getBoundingClientRect();
    setHeight(rect.height);
  }, []);

  return <div ref={ref} data-measured-height={height}>{children}</div>;
}
```

This is a measurement illustration; a real tooltip would use the measurement to calculate its position.

### `useEffect` vs `useLayoutEffect`

- `useEffect`: preferred for most external synchronization; does not block the browser paint in the same way.
- `useLayoutEffect`: runs before paint and can block painting, so it can hurt performance. Use only when the pre-paint timing is necessary.

Effects do not run during server rendering. Be careful when using layout effects in SSR applications.

## 17. `useImperativeHandle` — customize a ref exposed by a component

### What is it?

It lets a component customize which methods/values a parent receives through a ref instead of exposing its entire internal DOM node.

### When should you use it?

Rarely, when a parent genuinely needs an imperative command such as `focus()`, `scrollToTop()`, or `open()`. Prefer props and declarative state for normal UI behavior.

```jsx
import { forwardRef, useImperativeHandle, useRef } from "react";

const SearchInput = forwardRef(function SearchInput(props, ref) {
  const inputRef = useRef(null);

  useImperativeHandle(ref, () => ({
    focus() {
      inputRef.current?.focus();
    },
    clear() {
      if (inputRef.current) inputRef.current.value = "";
    }
  }), []);

  return <input ref={inputRef} {...props} />;
});

function SearchToolbar() {
  const searchRef = useRef(null);

  return (
    <>
      <SearchInput ref={searchRef} placeholder="Search" />
      <button onClick={() => searchRef.current?.focus()}>Focus</button>
      <button onClick={() => searchRef.current?.clear()}>Clear</button>
    </>
  );
}
```

In React 19, `ref` can be passed as a prop in function components; `forwardRef` remains common in existing code and compatibility-oriented examples. Check the React version and component API used by your project.

## 18. `useDebugValue` — label custom Hooks in React DevTools

This Hook is mainly for authors of custom Hooks. It adds a readable label to a custom Hook in React DevTools.

```jsx
import { useDebugValue, useState } from "react";

function useOnlineStatus() {
  const [online] = useState(true); // Simplified example only
  useDebugValue(online ? "Online" : "Offline");
  return online;
}
```

Most application developers do not need to call it directly.

---

# Part E — Custom Hooks (a major industry skill)

## 19. What is a custom Hook?

A **custom Hook** is a JavaScript function whose name starts with `use` and that can call other Hooks. It packages reusable stateful logic so multiple components can share the same behavior.

### Why use custom Hooks?

Without them, components often repeat the same Effect, event listener, loading state, or subscription logic. A custom Hook lets you reuse the logic without sharing the component's actual state instance.

> Important: Calling the same custom Hook in two components gives each component its own Hook state. It shares the logic, not one common state instance. To share one state instance, use Context, an external store, or a state library.

### Example 1: `useDebounce`

```jsx
import { useEffect, useState } from "react";

function useDebounce(value, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timerId);
  }, [value, delay]);

  return debouncedValue;
}

function ProductSearch({ products }) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 400);

  const results = products.filter(product =>
    product.name.toLowerCase().includes(debouncedQuery.toLowerCase())
  );

  return (
    <>
      <input value={query} onChange={event => setQuery(event.target.value)} />
      <p>Searching for: {debouncedQuery}</p>
      {results.map(product => <p key={product.id}>{product.name}</p>)}
    </>
  );
}
```

**Debounce meaning:** Wait until changes stop for a specified duration before applying the latest value. This is useful for reducing API requests while a user types. Unlike `useDeferredValue`, debounce uses a time delay.

### Example 2: `useWindowWidth`

```jsx
import { useEffect, useState } from "react";

function useWindowWidth() {
  const [width, setWidth] = useState(() =>
    typeof window === "undefined" ? 0 : window.innerWidth
  );

  useEffect(() => {
    function updateWidth() {
      setWidth(window.innerWidth);
    }

    window.addEventListener("resize", updateWidth);
    updateWidth();

    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  return width;
}

function ResponsiveMessage() {
  const width = useWindowWidth();
  return <p>Viewport width: {width}px</p>;
}
```

The `typeof window` check makes initialization safe in an SSR environment. A production hook may also need to consider hydration behavior and use an external-store pattern when appropriate.

### How to decide whether logic belongs in a custom Hook

Extract it when a component owns a meaningful reusable behavior: subscription, form logic, debounce, pagination, keyboard shortcuts, or a repeated stateful workflow. Do not create a custom Hook merely to hide a simple one-line expression.

---

# Part F — Industry Decisions & Comparisons

## 20. Which Hook should I choose?

| Requirement | Start with |
|---|---|
| Store UI data and re-render on change | `useState` |
| Complex state transitions with multiple action types | `useReducer` |
| Share a value through a component subtree | `useContext` |
| Access a DOM node or hold a non-UI mutable value | `useRef` |
| Synchronize with an external system | `useEffect` |
| Avoid a measured expensive calculation | `useMemo` |
| Keep callback identity stable for an optimized consumer | `useCallback` |
| Generate IDs for accessible form relationships | `useId` |
| Mark a state update as non-urgent | `useTransition` |
| Defer a value used by a slow UI section | `useDeferredValue` |
| Manage a form Action result and pending status | `useActionState` |
| Show temporary UI while an Action is pending | `useOptimistic` |
| Read pending status of a parent form from a child | `useFormStatus` |
| Subscribe to a store outside React | `useSyncExternalStore` |
| Read latest values from Effect event logic without re-syncing | `useEffectEvent` |
| Measure layout before paint | `useLayoutEffect` |
| Expose a limited imperative API through a ref | `useImperativeHandle` |

## 21. Common interview comparisons

### `useState` vs `useRef`

- Both persist values across renders.
- `useState` updates schedule a re-render; `ref.current` updates do not.
- Use state for UI. Use refs for DOM nodes and mutable values not needed to render.

### `useEffect` vs `useLayoutEffect`

- Both synchronize after a commit.
- `useLayoutEffect` runs before paint and can block it.
- Prefer `useEffect`; use layout effect only when pre-paint measurement/correction is necessary.

### `useMemo` vs `useCallback`

- `useMemo` caches a returned calculation result.
- `useCallback` caches a function identity.
- Both are optimization tools, not mandatory syntax.

### `useState` vs `useReducer`

- `useState`: simple, direct state updates.
- `useReducer`: centralized transition logic, multiple actions, complex related state.

### `useTransition` vs `useDeferredValue`

- `useTransition`: marks the update as non-urgent where you schedule it.
- `useDeferredValue`: produces a deferred version of a value you already have.
- Neither is a fixed-delay debounce.

### Context vs Redux/Zustand

- Context transports values through a subtree.
- Redux/Zustand provide external/shared state-management patterns and often selectors/devtools or more controlled subscription models.
- A remote API cache is a separate concern; consider React Query/TanStack Query, SWR, or framework data APIs.

---

## 22. Mistakes that appear in real code reviews

1. **Calling Hooks conditionally.** Move the Hook to the component's top level; conditionally render the result instead.
2. **Mutating state.** Use new arrays/objects (`map`, `filter`, spread) so React can detect changes reliably.
3. **Reading state immediately after setting it.** The current function still sees the current render's snapshot.
4. **Missing Effect cleanup.** Remove listeners, clear timers, disconnect observers/sockets, and abort obsolete requests.
5. **Using Effects for derived data.** Calculate during render; use `useMemo` only if the calculation needs optimization.
6. **Ignoring dependency warnings.** Restructure the Effect rather than hiding a real dependency.
7. **Memoizing everything.** Measure first; manual memoization can make code harder to understand and may be redundant with React Compiler.
8. **Using array index as a key for changing lists.** Prefer stable item IDs. `useId` is not a list-key generator.
9. **Using refs for displayed state.** Ref changes do not re-render the component.
10. **Fetching in every component independently.** Consider a shared cache/data-fetching layer or framework loader to prevent duplicate requests and inconsistent cache behavior.
11. **Assuming Strict Mode's extra Effect cycle is a production bug.** It is a development check that exposes missing cleanup or non-idempotent logic.
12. **Putting secrets in client components.** Anything bundled for the browser must be treated as visible to the client. Keep secret-bearing work on the server.

---

## 23. React + Next.js App Router: an important practical rule

In the Next.js App Router, pages and layouts are Server Components by default. Hooks such as `useState`, `useEffect`, and `useContext`, event handlers, and browser APIs belong in **Client Components**.

Add the directive at the top of the client entry file, before imports:

```jsx
"use client";

import { useState } from "react";

export default function QuantityPicker() {
  const [quantity, setQuantity] = useState(1);

  return (
    <button onClick={() => setQuantity(q => q + 1)}>
      Quantity: {quantity}
    </button>
  );
}
```

You do not need to add `"use client"` to every child file. It defines a client entry boundary. Keep as much data fetching and non-interactive work on the server as is appropriate, and move only the interactive parts to Client Components. Props crossing the Server/Client boundary must be serializable.

---

# Part G — Practice Plan & Interview Check

## 24. Practice these in order

1. **Counter + multiple updates:** demonstrate state snapshots and functional updater form.
2. **Controlled form:** build name/email/password inputs using `useState`; show validation errors.
3. **Todo list:** add, complete, filter, and delete items without mutating arrays.
4. **API component:** loading/error/success states; fetch on an ID change; abort/ignore stale requests.
5. **Theme context:** implement `ThemeProvider` and `useTheme` custom Hook.
6. **Cart reducer:** `ADD_ITEM`, `REMOVE_ITEM`, `CHANGE_QUANTITY`, `CLEAR_CART`.
7. **Search optimization:** compare normal filtering with `useMemo`; profile before deciding whether it helps.
8. **Stable child callback:** use `memo` and `useCallback`, then remove memoization and observe what changes.
9. **Debounced search:** build `useDebounce`; compare network request count with immediate search.
10. **Action form:** use `useActionState` and `useFormStatus` if your React/framework setup supports Actions.

## 25. Interview questions with compact answers

**Q1. What is a Hook?**  
A function that lets a function component use React features such as state, context, refs, and Effects.

**Q2. Why must Hooks be called at the top level?**  
React relies on a stable Hook call order across renders to associate state with the correct Hook call.

**Q3. What causes a component to re-render?**  
Among common causes: its state changes, its parent renders, or a context value it consumes changes. Memoization can sometimes skip work when props are unchanged, but it does not block context updates.

**Q4. What is state batching?**  
React groups multiple state updates and processes them together to avoid unnecessary intermediate renders.

**Q5. What is a stale state snapshot?**  
An event handler sees the state/props from the render that created it. Calling a setter does not mutate that snapshot.

**Q6. Why use a functional state updater?**  
When the next state depends on the previous queued state: `setCount(c => c + 1)`.

**Q7. What is the dependency array in `useEffect`?**  
It identifies reactive values used by the Effect. React compares them with `Object.is` and re-synchronizes when one changes.

**Q8. What is Effect cleanup?**  
The function returned by an Effect. React runs it before re-running that Effect with changed dependencies and when the component is removed.

**Q9. Why can an Effect run twice in development?**  
Strict Mode runs an extra setup/cleanup cycle to test whether the Effect correctly cleans up. This is development-only behavior.

**Q10. Is `useEffect` the right place for every API call?**  
No. It can synchronize with a network request, but framework loaders or a server-state library may provide better caching, deduplication, retries, and lifecycle handling.

**Q11. Can `useEffect` callback be `async`?**  
Do not make the Effect callback itself async because it must return either nothing or a cleanup function. Define an async function inside it and call that function.

**Q12. What is prop drilling?**  
Passing data through intermediate components that do not need it. Context can help when many descendants need the value.

**Q13. Does `useRef` cause a re-render when `.current` changes?**  
No. That is the main difference from state.

**Q14. What is a reducer?**  
A pure function `(state, action) => nextState` that centralizes how state changes.

**Q15. What is an action payload?**  
Data attached to an action object so the reducer knows what information is needed to perform the update.

**Q16. When is `useMemo` useful?**  
When a calculation is expensive or a stable value identity is needed for a measured optimization.

**Q17. When is `useCallback` useful?**  
When stable function identity prevents unnecessary work in memoized consumers or is needed for a dependency relationship.

**Q18. Does `useCallback` stop a component from re-rendering?**  
No. It preserves a function identity. A memoized child may then skip a render if its other props are also unchanged.

**Q19. Is `useMemo` guaranteed to keep a value forever?**  
No. It is a performance optimization cache; code correctness must not depend on the cache being permanent.

**Q20. Is `useDeferredValue` the same as debounce?**  
No. It defers rendering priority; debounce waits for a specified period of inactivity.

**Q21. Does `useTransition` make JavaScript calculations faster?**  
No. It marks updates as non-urgent so React can prioritize other work.

**Q22. Why not use `useId` as a list key?**  
List keys should come from stable data identity. `useId` is designed for accessibility IDs, not data identity.

**Q23. What is a custom Hook?**  
A reusable function starting with `use` that composes built-in Hooks. Each call has its own state unless it connects to shared state/context/store.

**Q24. What is the difference between client state and server state?**  
Client state is owned by the UI (open menu, selected tab). Server state is remote data with caching, freshness, refetching, and synchronization concerns. They often deserve different tools.

**Q25. Can regular Hooks be used inside a Next.js Server Component?**  
Interactive Hooks such as `useState` and `useEffect` require a Client Component. Server Components are the default in the App Router; place `"use client"` at the client entry boundary when needed.

---

## 26. Final cheat sheet — what to master for industry

### Must-master

- `useState`
- `useEffect` (especially cleanup and dependency reasoning)
- `useContext`
- `useRef`
- `useReducer`
- Custom Hooks

### Strongly useful

- `useMemo`
- `useCallback`
- `useTransition`
- `useDeferredValue`
- `useId`

### Modern / specialized — know when they exist

- `useActionState`
- `useOptimistic`
- `useFormStatus` (`react-dom`)
- `useSyncExternalStore`
- `useEffectEvent`
- `useLayoutEffect`
- `useImperativeHandle`
- `useDebugValue`

**The industry-level skill is not memorizing every Hook.** It is choosing the correct tool, understanding render snapshots, writing correct dependencies and cleanup, avoiding unnecessary Effects, and keeping state ownership clear.

---

# Official References (use these as the source of truth)

1. [Built-in React Hooks — overview](https://react.dev/reference/react/hooks)
2. [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)
3. [`useState`](https://react.dev/reference/react/useState)
4. [`useEffect`](https://react.dev/reference/react/useEffect)
5. [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
6. [`useContext`](https://react.dev/reference/react/useContext)
7. [`useRef`](https://react.dev/reference/react/useRef)
8. [`useReducer`](https://react.dev/reference/react/useReducer)
9. [`useMemo`](https://react.dev/reference/react/useMemo)
10. [`useCallback`](https://react.dev/reference/react/useCallback)
11. [`useTransition`](https://react.dev/reference/react/useTransition)
12. [`useDeferredValue`](https://react.dev/reference/react/useDeferredValue)
13. [`useId`](https://react.dev/reference/react/useId)
14. [`useActionState`](https://react.dev/reference/react/useActionState)
15. [`useOptimistic`](https://react.dev/reference/react/useOptimistic)
16. [`useFormStatus`](https://react.dev/reference/react-dom/hooks/useFormStatus)
17. [`useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)
18. [`useEffectEvent`](https://react.dev/reference/react/useEffectEvent)
19. [`useLayoutEffect`](https://react.dev/reference/react/useLayoutEffect)
20. [Next.js — Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)

*Notes prepared for learning and interview revision. Always check the official reference for version-specific behavior and the conventions used by your actual project.*
