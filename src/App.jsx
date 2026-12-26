import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Client Pages
import Home from './Pages/Cliente/Home';
import Companies from './Pages/Cliente/Companies';
import CompanyDetails from './Pages/Cliente/CompanyDetails';
import CompareCompanies from './Pages/Cliente/CompareCompanies';
import BookInspection from './Pages/Cliente/BookInspection';
import AdvertiseWithUs from './Pages/Cliente/AdvertiseWithUs';
import AboutUs from './Pages/Cliente/AboutUs';
import MyBookings from './Pages/Cliente/MyBookings';
import MyProperties from './Pages/Cliente/MyProperties';
import BookingDetails from './Pages/Cliente/BookingDetails';
import Payment from './Pages/Cliente/Payment';
import InspectionReport from './Pages/Cliente/InspectionReport';
import Register from './Pages/Cliente/Register';
import VerifyReport from './Pages/Cliente/VerifyReport';

// Auth & Setup Pages
import Login from './Pages/login/Login';
import SetPassword from './Pages/login/SetPassword';
import ForgotPassword from './Pages/login/ForgotPassword';
import ForgotPasswordSent from './Pages/login/ForgotPasswordSent';
import ResetPassword from './Pages/login/ResetPassword';
import ResetLinkInvalid from './Pages/login/ResetLinkInvalid';
import VerifyOtp from './Pages/Cliente/VerifyOtp';

// Company Portal Pages
import RegisterCompany from './Pages/company/RegisterCompany';
import RequestSubmitted from './Pages/company/RequestSubmitted';
import CompanyDashboard from './Pages/company/CompanyDashboard';
import CompanyOrders from './Pages/company/CompanyOrders';
import OfficePrices from './Pages/company/OfficePrices';
import OfficeSchedule from './Pages/company/OfficeSchedule';
import OfficeEngineers from './Pages/company/OfficeEngineers';
import OfficeLayout from './components/OfficeLayout';
import AdminLayout from './components/AdminLayout';
import EngineerLayout from './components/EngineerLayout';
import AdminAuditLogPage from './Pages/admin/AdminAuditLogPage';
import AddEngineer from './Pages/company/AddEngineer';

// Engineer Portal Pages
import EngineerInspections from './Pages/engineer/EngineerInspections';
import WriteReport from './Pages/engineer/WriteReport';
import OfficeReport from './Pages/company/OfficeReport';
import OfficeReviews from './Pages/company/OfficeReviews';

// Admin Portal Pages
import AdminRequests from './Pages/admin/AdminRequests';
import AdminRequestDetails from './Pages/admin/AdminRequestDetails';
import AdminOffices from './Pages/admin/AdminOffices';
import AdminReviews from './Pages/admin/AdminReviews';
import AdminAdRequests from './Pages/admin/AdminAdRequests';
import AdminAdRequestDetails from './Pages/admin/AdminAdRequestDetails';
import AdminAds from './Pages/admin/AdminAds';
import AdminCommission from './Pages/admin/AdminCommission';
import ProfilePage from './Pages/Profile/ProfilePage';
import Notifications from './Pages/Cliente/Notifications';
import RequireRole from './components/RequireRole';
import AutoReveal from './components/AutoReveal';
import { ThemeSync } from './hooks/useTheme';

function App() {
  return (
    <BrowserRouter>
      <AutoReveal />
      <ThemeSync />
      <Routes>
        {/* Landing & Public Pages */}
        <Route path="/" element={<Home />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/company/:id" element={<CompanyDetails />} />
        <Route path="/compare" element={<CompareCompanies />} />
        {/* The QR on a report opens this page. Public: a buyer who was handed the PDF has no account */}
        <Route path="/verify/:token" element={<VerifyReport />} />
        <Route path="/advertise" element={<AdvertiseWithUs />} />
        <Route path="/about" element={<AboutUs />} />

        {/* Client Booking & Inspection Pages */}
        <Route element={<RequireRole roles={['Client']} />}>
          <Route path="/book-inspection" element={<BookInspection />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="/my-properties" element={<MyProperties />} />
          <Route path="/booking/:id" element={<BookingDetails />} />
          <Route path="/payment/:id" element={<Payment />} />
          <Route path="/report/:id" element={<InspectionReport />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>

        {/* Authentication & Onboarding */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/forgot-password-sent" element={<ForgotPasswordSent />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/reset-link-invalid" element={<ResetLinkInvalid />} />
        <Route path="/set-password" element={<SetPassword />} />

        {/* Company Registration & Portal */}
        <Route path="/register-company" element={<RegisterCompany />} />
        <Route path="/request-submitted" element={<RequestSubmitted />} />
        <Route element={<RequireRole roles={['Office']} />}>
          <Route element={<OfficeLayout />}>
            <Route path="/company/dashboard" element={<CompanyDashboard />} />
            <Route path="/company/orders" element={<CompanyOrders />} />
            <Route path="/company/orders/:id/report" element={<OfficeReport />} />
            <Route path="/company/prices" element={<OfficePrices />} />
            <Route path="/company/schedule" element={<OfficeSchedule />} />
            <Route path="/company/engineers" element={<OfficeEngineers />} />
            <Route path="/company/engineers/add" element={<AddEngineer />} />
            <Route path="/company/reviews" element={<OfficeReviews />} />
            <Route path="/company/advertise" element={<AdvertiseWithUs portal />} />
            <Route path="/company/account" element={<ProfilePage portal />} />
          </Route>
          {/* old addresses */}
          <Route path="/company/profile" element={<Navigate to="/company/account?tab=office" replace />} />
          <Route path="/company/info" element={<Navigate to="/company/account?tab=office" replace />} />
          <Route path="/company/add-engineer" element={<Navigate to="/company/engineers/add" replace />} />
        </Route>

        {/* Engineer Portal */}
        <Route element={<RequireRole roles={['Engineer']} />}>
          <Route element={<EngineerLayout />}>
            <Route path="/engineer/inspections" element={<EngineerInspections />} />
            <Route path="/engineer/write-report" element={<WriteReport />} />
            <Route path="/engineer/write-report/:id" element={<WriteReport />} />
            <Route path="/engineer/profile" element={<Navigate to="/engineer/account" replace />} />
            <Route path="/engineer/account" element={<ProfilePage portal />} />
          </Route>
        </Route>

        {/* Admin Portal */}
        <Route element={<RequireRole roles={['Admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/requests" element={<AdminRequests />} />
            <Route path="/admin/request/:id" element={<AdminRequestDetails />} />
            <Route path="/admin/offices" element={<AdminOffices />} />
            <Route path="/admin/reviews" element={<AdminReviews />} />
            <Route path="/admin/ad-requests" element={<AdminAdRequests />} />
            <Route path="/admin/ad-request/:id" element={<AdminAdRequestDetails />} />
            <Route path="/admin/ads" element={<AdminAds />} />
            <Route path="/admin/commission" element={<AdminCommission />} />
            <Route path="/admin/audit-log" element={<AdminAuditLogPage />} />
            <Route path="/admin/account" element={<ProfilePage portal />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
