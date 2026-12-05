import { createBrowserRouter } from 'react-router-dom';
import { PublicLayout } from '@/app/layouts/PublicLayout';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { DashboardLayout } from '@/app/layouts/DashboardLayout';
import { GuestOnly, RequireRole } from './guards';
import { LandingPage } from '@/features/landing/LandingPage';
import { AboutPage } from '@/features/static/AboutPage';
import { ServicesPage } from '@/features/static/ServicesPage';
import { ContactPage } from '@/features/static/ContactPage';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { ProviderRegisterPage } from '@/features/auth/pages/ProviderRegisterPage';
import { DoctorDetailsPage } from '@/features/doctors/DoctorDetailsPage';
import { FacilityDetailsPage } from '@/features/facilities/FacilityDetailsPage';
import { EmergencyPage } from '@/features/emergency/EmergencyPage';
import { BookingPage } from '@/features/appointments/BookingPage';
import { PatientOverviewPage } from '@/features/patient/PatientOverviewPage';
import { PatientAppointmentsPage } from '@/features/patient/PatientAppointmentsPage';
import { PatientReservationsPage } from '@/features/patient/PatientReservationsPage';
import { PatientFavoritesPage } from '@/features/patient/PatientFavoritesPage';
import { ProfilePage } from '@/features/patient/ProfilePage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { ForgotPasswordPage } from '@/features/auth/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { PatientPrescriptionsPage } from '@/features/patient/PatientPrescriptionsPage';
import { PatientLabOrdersPage } from '@/features/patient/PatientLabOrdersPage';
import { DoctorOverviewPage } from '@/features/doctor/DoctorOverviewPage';
import { DoctorAppointmentsPage } from '@/features/doctor/DoctorAppointmentsPage';
import { DoctorQueuePage } from '@/features/doctor/DoctorQueuePage';
import { DoctorSchedulePage } from '@/features/doctor/DoctorSchedulePage';
import { DoctorPrescriptionsPage } from '@/features/doctor/DoctorPrescriptionsPage';
import { DoctorProfilePage } from '@/features/doctor/DoctorProfilePage';
import { PharmacyOverviewPage } from '@/features/pharmacy/PharmacyOverviewPage';
import { PharmacyInventoryPage } from '@/features/pharmacy/PharmacyInventoryPage';
import { PharmacyReservationsPage } from '@/features/pharmacy/PharmacyReservationsPage';
import { PharmacyAlternativesPage } from '@/features/pharmacy/PharmacyAlternativesPage';
import { LabOverviewPage } from '@/features/lab/LabOverviewPage';
import { LabOrdersPage } from '@/features/lab/LabOrdersPage';
import { LabTestsPage } from '@/features/lab/LabTestsPage';
import { FacilityOverviewPage } from '@/features/facility/FacilityOverviewPage';
import { FacilityInfoPage } from '@/features/facility/FacilityInfoPage';
import { FacilityHoursPage } from '@/features/facility/FacilityHoursPage';
import { FacilityDoctorsPage } from '@/features/facility/FacilityDoctorsPage';
import { FacilityAppointmentsPage } from '@/features/facility/FacilityAppointmentsPage';
import { AdminOverviewPage } from '@/features/admin/AdminOverviewPage';
import { AdminVerificationsPage } from '@/features/admin/AdminVerificationsPage';
import { AdminUsersPage } from '@/features/admin/AdminUsersPage';
import { AdminFacilitiesPage } from '@/features/admin/AdminFacilitiesPage';
import { AdminSpecialtiesPage } from '@/features/admin/AdminSpecialtiesPage';
import { AdminReviewsPage } from '@/features/admin/AdminReviewsPage';
import { AdminAuditPage } from '@/features/admin/AdminAuditPage';
import { AdminCatalogPage } from '@/features/admin/AdminCatalogPage';
import { ClinicsPage } from '@/features/clinics/ClinicsPage';
import { MedicinesPage } from '@/features/medicines/MedicinesPage';
import { HospitalsPage } from '@/features/hospitals/HospitalsPage';
import { DoctorsPage } from '@/features/doctors/DoctorsPage';
import { LabsPage } from '@/features/labs/LabsPage';
import { PharmaciesPage } from '@/features/pharmacies/PharmaciesPage';
import { ForbiddenPage, NotFoundPage, RouteErrorPage } from '@/features/errors/ErrorPages';
function dashboard(role, prefix, children) {
  return {
    path: prefix,
    element: (
      <RequireRole roles={[role]}>
        <DashboardLayout role={role} />
      </RequireRole>
    ),
    children: [...children, { path: 'notifications', element: <NotificationsPage /> }],
  };
}
const withErrorElement = (routes) => routes.map((r) => ({ errorElement: <RouteErrorPage />, ...r }));
export const router = createBrowserRouter(withErrorElement([
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'doctors', element: <DoctorsPage /> },
      { path: 'doctors/:id', element: <DoctorDetailsPage /> },
      { path: 'hospitals', element: <HospitalsPage /> },
      { path: 'hospitals/:id', element: <FacilityDetailsPage /> },
      { path: 'clinics', element: <ClinicsPage /> },
      { path: 'clinics/:id', element: <FacilityDetailsPage /> },
      { path: 'labs', element: <LabsPage /> },
      { path: 'labs/:id', element: <FacilityDetailsPage /> },
      { path: 'pharmacies', element: <PharmaciesPage /> },
      { path: 'pharmacies/:id', element: <FacilityDetailsPage /> },
      { path: 'medicines', element: <MedicinesPage /> },
      { path: 'emergency', element: <EmergencyPage /> },
      {
        path: 'book/:doctorId',
        element: (
          <RequireRole roles={['Patient']}>
            <BookingPage />
          </RequireRole>
        ),
      },
      { path: '403', element: <ForbiddenPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: (
      <GuestOnly>
        <AuthLayout />
      </GuestOnly>
    ),
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'register/provider', element: <ProviderRegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
    ],
  },
  dashboard('Patient', 'patient', [
    { index: true, element: <PatientOverviewPage /> },
    { path: 'appointments', element: <PatientAppointmentsPage /> },
    { path: 'reservations', element: <PatientReservationsPage /> },
    { path: 'favorites', element: <PatientFavoritesPage /> },
    { path: 'prescriptions', element: <PatientPrescriptionsPage /> },
    { path: 'lab-results', element: <PatientLabOrdersPage /> },
    { path: 'home-services', element: <PatientLabOrdersPage home /> },
    { path: 'profile', element: <ProfilePage /> },
  ]),
  dashboard('Doctor', 'doctor', [
    { index: true, element: <DoctorOverviewPage /> },
    { path: 'appointments', element: <DoctorAppointmentsPage /> },
    { path: 'queue', element: <DoctorQueuePage /> },
    { path: 'schedule', element: <DoctorSchedulePage /> },
    { path: 'prescriptions', element: <DoctorPrescriptionsPage /> },
    { path: 'profile', element: <DoctorProfilePage /> },
  ]),
  dashboard('FacilityManager', 'facility', [
    { index: true, element: <FacilityOverviewPage /> },
    { path: 'info', element: <FacilityInfoPage /> },
    { path: 'hours', element: <FacilityHoursPage /> },
    { path: 'doctors', element: <FacilityDoctorsPage /> },
    { path: 'appointments', element: <FacilityAppointmentsPage /> },
  ]),
  dashboard('Pharmacist', 'pharmacy', [
    { index: true, element: <PharmacyOverviewPage /> },
    { path: 'inventory', element: <PharmacyInventoryPage /> },
    { path: 'reservations', element: <PharmacyReservationsPage /> },
    { path: 'alternatives', element: <PharmacyAlternativesPage /> },
  ]),
  dashboard('LabManager', 'lab', [
    { index: true, element: <LabOverviewPage /> },
    { path: 'orders', element: <LabOrdersPage /> },
    { path: 'home-requests', element: <LabOrdersPage home /> },
    { path: 'tests', element: <LabTestsPage /> },
  ]),
  dashboard('Admin', 'admin', [
    { index: true, element: <AdminOverviewPage /> },
    { path: 'verifications', element: <AdminVerificationsPage /> },
    { path: 'users', element: <AdminUsersPage /> },
    { path: 'facilities', element: <AdminFacilitiesPage /> },
    { path: 'specialties', element: <AdminSpecialtiesPage /> },
    { path: 'catalog', element: <AdminCatalogPage /> },
    { path: 'reviews', element: <AdminReviewsPage /> },
    { path: 'audit-logs', element: <AdminAuditPage /> },
  ]),
]));
