import {
  CustomerBookingHome,
  CustomerBookingsPage,
  CustomerBookingPage,
} from './CustomerBookings.jsx';
import { PaymentTestPage, PaymentReturnPage } from '../../payments/PaymentPages.jsx';
import { bookingPaths } from './bookings.js';
import { paths } from '../../../app/paths.js';

// Spread into roleScreens.customer, replacing its existing customerHome entry.
// AppRouter's existing ProtectedScreen and sign-in return rules apply to all entries.
export const g7CustomerScreens = [
  { path: paths.customerHome, element: <CustomerBookingHome /> },
  { path: bookingPaths.list, element: <CustomerBookingsPage /> },
  { path: bookingPaths.detail, element: <CustomerBookingPage /> },
  { path: bookingPaths.checkout, element: <PaymentTestPage /> },
  { path: '/payments/test', element: <PaymentTestPage /> },
  { path: bookingPaths.paymentReturn, element: <PaymentReturnPage /> },
];
