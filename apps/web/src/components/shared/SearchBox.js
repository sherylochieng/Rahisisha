'use client';

/**
 * FILE: apps/web/src/components/shared/SearchBox.js   (Week 30 Day 5, Batch C1b)
 *
 * RELATED FILES:
 *  - apps/web/docs/src/components/shared/SearchBox.md : guide.
 *  - apps/web/src/components/owner/StockToolbar.js : uses it and does the search.
 *  - apps/web/src/components/owner/orders/OrdersFilterBar.js : the Orders search this one copies (navy border, orange button).
 *
 * WHY THIS FILE EXISTS: the Stock search must look and work like the Orders search: a box with a visible orange Search button,
 *   an x to clear, and it searches when you tap the button OR press Enter. (Before, it searched only by itself after a pause,
 *   so it felt like nothing happened.)
 * WHY IMPORTANT: some people never press Enter; they look for a button.
 * DANGER: if the x only emptied the text but did not search again, the list would stay filtered while the box looks empty.
 * WHAT IT SOLVES: type "shirt", tap Search, see 2 products; tap x, see all products again.
 * SYSTEM DESIGN: a <form>, controlled by the parent. Form submit -> onSearch(); x -> onClear(). It never touches the address itself.
 * SYSTEM DESIGN PRINCIPLE: controlled component, one source of truth (the toolbar owns the text).
 * RULES: 44 px high; navy border; orange block on the right with a magnifier and the word Search (the word hides on a very narrow phone);
 *   x only when there is text; 100 characters at most (the API's limit).
 * DECISIONS: a real form, so Enter and the button are the same event and the browser handles the keyboard.
 * TRADEOFFS: no search-as-you-type; one more tap, but it is clear and predictable.
 * HOW TO USE: <SearchBox value={text} onChange={setText} onSearch={run} onClear={clear} placeholder="..." label="..." />
 * REUSE IN FUTURE PROJECTS: customers, bookings, invoices: same props.
 * WHEN SOMETHING GOES WRONG: button does nothing -> the parent's onSearch is not changing the address; x does nothing -> onClear ignored.
 */

export default function SearchBox({ value, onChange, onSearch, onClear, placeholder, label }) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch();
      }}
      className="relative flex h-11 min-w-0 flex-1"
    >
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={100}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        className="h-11 min-w-0 flex-1 rounded-l-xl border border-r-0 border-brand-navy bg-white pl-3 pr-10 text-base text-brand-navy outline-none placeholder:text-gray-500"
      />
      {/* The clear x sits inside the box, left of the orange button. */}
      {value !== '' && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear the search"
          className="absolute right-[88px] top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-xl leading-none text-gray-500 hover:bg-gray-100 hover:text-brand-navy sm:right-[96px]"
        >
          &times;
        </button>
      )}
      {/* The orange Search button, attached to the box like on Orders. */}
      <button
        type="submit"
        aria-label="Search"
        className="flex h-11 shrink-0 items-center gap-1.5 rounded-r-xl border border-brand-orange bg-brand-orange px-3 text-sm font-bold text-white hover:opacity-90 active:scale-95 sm:px-4"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <span>Search</span>
      </button>
    </form>
  );
}
