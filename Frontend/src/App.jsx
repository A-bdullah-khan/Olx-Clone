import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import HomePage from './pages/HomePage'
import MyAdsPage from './pages/MyAdsPage'
import FavoritesPage from './pages/FavoritesPage'
import BlogPage from './pages/BlogPage'
import OrdersAndBillingLayout from './pages/orders-and-billing/Layout'
import OrdersPage from './pages/orders-and-billing/OrdersPage'
import AddressesPage from './pages/orders-and-billing/AddressesPage'
import PackagesPage from './pages/orders-and-billing/PackagesPage'
import SettingsLayout from './pages/settings/Layout'
import PrivacyPage from './pages/settings/PrivacyPage'
import NotificationsPage from './pages/settings/NotificationsPage'
import SearchResultsPage from './pages/SearchResultsPage'
import AdDetailPage from './pages/AdDetailPage'
import ChatPage from './pages/chat/ChatPage'
import PostLayout from './pages/post/PostLayout'
import CategorySelectorPage from './pages/post/CategorySelectorPage'
import PostAttributesPage from './pages/post/PostAttributesPage'

function App() {
  return (
    <Routes>
      <Route
        path="post"
        element={
          <RequireAuth promptLogin>
            <PostLayout />
          </RequireAuth>
        }
      >
        <Route index element={<CategorySelectorPage />} />
        <Route path="attributes" element={<PostAttributesPage />} />
      </Route>

      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route
          path="myads"
          element={
            <RequireAuth>
              <MyAdsPage />
            </RequireAuth>
          }
        />
        <Route
          path="favorites"
          element={
            <RequireAuth>
              <FavoritesPage />
            </RequireAuth>
          }
        />
        <Route
          path="orders-and-billing"
          element={
            <RequireAuth>
              <OrdersAndBillingLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="orders" replace />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="addresses" element={<AddressesPage />} />
          <Route path="packages" element={<PackagesPage />} />
        </Route>
        <Route
          path="settings"
          element={
            <RequireAuth>
              <SettingsLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="privacy" replace />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="blog" element={<BlogPage />} />
        <Route path="search" element={<SearchResultsPage />} />
        <Route path="ad/:id" element={<AdDetailPage />} />
        <Route
          path="chats"
          element={
            <RequireAuth>
              <ChatPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
