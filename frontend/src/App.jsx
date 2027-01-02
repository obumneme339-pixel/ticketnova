import { Routes, Route, useLocation, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import SupportWidgets from './components/SupportWidgets';
import Home from './pages/Home';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import ArtistDetail from './pages/ArtistDetail';
import Checkout from './pages/Checkout';
import MyBookings from './pages/MyBookings';
import CustomerDashboard from './pages/CustomerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import SellerDashboard from './pages/SellerDashboard';
import About from './pages/About';
import Contact from './pages/Contact';
import FAQ from './pages/FAQ';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import RefundPolicy from './pages/RefundPolicy';
import DeliveryInfo from './pages/DeliveryInfo';
import TicketView from './pages/TicketView';
import VerifyTicket from './pages/VerifyTicket';

import {
  SuperAdminLogin,
  SuperAdminForgot,
  SuperAdminResetPassword,
  SuperAdminEmergencyRecovery,
} from './pages/SuperAdminAuth';

export default function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isSuperAdminRoute = location.pathname.startsWith('/super-admin');
  const hideChrome = isAdminRoute || isSuperAdminRoute;

  return (
    <div className="app-shell">
      <ScrollToTop />

      {!hideChrome && <Navbar />}

      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/artists/:slug" element={<ArtistDetail />} />
          <Route path="/checkout/:ticketId" element={<Checkout />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/ticket/:id" element={<TicketView />} />
          <Route path="/verify/:id" element={<VerifyTicket />} />
          <Route path="/dashboard" element={<CustomerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/seller" element={<SellerDashboard />} />

          {/* Super Admin dedicated auth & recovery */}
          <Route path="/super-admin" element={<SuperAdminLogin />} />
          <Route path="/super-admin/login" element={<SuperAdminLogin />} />
          <Route path="/super-admin/forgot-password" element={<SuperAdminForgot />} />
          <Route path="/super-admin/reset-password" element={<SuperAdminResetPassword />} />
          <Route path="/super-admin/emergency-recovery" element={<SuperAdminEmergencyRecovery />} />

          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/delivery-info" element={<DeliveryInfo />} />
        </Routes>
      </main>

      {!hideChrome && <Footer />}
      {!hideChrome && <SupportWidgets />}
    </div>
  );
}