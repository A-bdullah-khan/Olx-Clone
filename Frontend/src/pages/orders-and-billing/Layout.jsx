import { NavLink, Outlet } from 'react-router-dom'

const NAV_ITEMS = [
  { label: 'My Orders', to: '/orders-and-billing/orders' },
  { label: 'My Bought Packages', to: '/orders-and-billing/packages' },
  { label: 'My Addresses', to: '/orders-and-billing/addresses' },
  { label: 'My Payment Options', to: '/orders-and-billing/billing' },
]

function OrdersAndBillingLayout() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[240px_1fr]">
      <aside className="h-fit overflow-hidden rounded-xl border border-gray-200 bg-white">
        <nav className="flex flex-col">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-l-4 border-olx bg-olx/5 text-olx-dark'
                    : 'border-l-4 border-transparent text-gray-600 hover:bg-gray-50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <section>
        <Outlet />
      </section>
    </div>
  )
}

export default OrdersAndBillingLayout
