**FILE: apps/web/src/components/shop/ShopBagView.js**

## RELATED FILES

- [apps/web/src/components/shop/ShopBagView.js](../../../../src/components/shop/ShopBagView.js) the code
- [apps/web/src/lib/myOrders.js](../../../../src/lib/myOrders.js) rowsForShop, defaultShopTab, shopTabLabel
- [apps/web/src/components/market/MyOrdersView.js](../../../../src/components/market/MyOrdersView.js) exports the OrderRow card
- [apps/web/src/hooks/useMyOrders.js](../../../../src/hooks/useMyOrders.js) rows and live payment checks
- [apps/web/tests/myOrdersShop.test.mjs](../../../../tests/myOrdersShop.test.mjs) tests the rules

## WHY THIS FILE EXISTS

The shop's own baskets and orders, with two big visible tabs: Baskets (this shop's unpaid basket with a Pay button) and Orders (payments waiting or paid at this shop).

## WHY IMPORTANT / DANGER

Showing other shops' orders here would leak how the shopper buys elsewhere and confuse them. The Delivered / awaiting-delivery tabs come with the status tracker, because the owner has to mark orders first.

## SYSTEM DESIGN

Browser storage -> useCart / useMyOrders -> rowsForShop -> OrderRow cards. No new API call. 1 shop or 10,000: all on the shopper's phone.

## HOW TO USE (worked example)

```js
<CartProvider slug={slug}><ShopBagView slug={slug} /></CartProvider>
```

## REUSE IN FUTURE PROJECTS

Any single-vendor site: tabs "To pay" and "My orders". Swap the hooks for your own data.

## LINE BY LINE

`picked` is null until the shopper taps a tab; then `defaultShopTab(count, mine.length)` decides (unpaid basket first). `mine = rowsForShop(rows, slug)` keeps only this shop. `others` counts rows from other shops and decides whether the quiet "See orders from other shops" link appears. The tabs are two big buttons (`role="tab"`, filled when active). The Baskets tab reuses BasketLines and offers Pay with M-Pesa. The Orders tab shows the "Check now" line while payments wait and one `OrderRow` per order.

## WHEN SOMETHING GOES WRONG

| Symptom | Cause |
|---|---|
| Orders empty | paid on another phone or browser |
| Basket empty after paying | cleared on purpose |
| Basket tab blank | page not inside CartProvider |

## IF YOU ONLY READ THIS PART

Two tabs, this shop only, same cards as the marketplace.

## ADDED (shared board)

The Orders tab now renders `<OrdersBoard rows={mine} Card={OrderRow} />` ([OrdersBoard.md](../market/OrdersBoard.md)), so this shop's orders get the filter buttons, the labelled tracker, the contact note and the delivery pop-up, same as the marketplace orders page. The empty state, the "Check now" line and the link to other shops' orders stay.

## ADDED (Week 30 Day 4, wide page, same grid for baskets and orders)

The page around this component is now wide (`max-w-5xl`), the width the marketplace uses. Two things follow:
- The Orders section has no width limit, so the order cards sit exactly like the marketplace orders page (two columns on a wide screen).
- The Baskets section is now `grid gap-3 md:grid-cols-2`, the same grid the order cards use. The basket card keeps its own design; it simply takes one column, so it is as wide as an order card instead of stretching across the page or being squeezed into a narrow column.
- The two big tab buttons keep their size (`max-w-lg`).

When something goes wrong: the basket card stretches across the whole page -> the `md:grid-cols-2` grid was removed from the Baskets `section`.
