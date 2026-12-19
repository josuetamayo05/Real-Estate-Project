import { Route, Routes } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AdminLogin } from './AdminLogin';
import { AdminDashboard } from './AdminDashboard';
import { AdminPropertyEdit } from './AdminPropertyEdit';
import { RequireAdmin } from './RequireAdmin';

export default function AdminRoutes() {
  return (
    <>
      <Helmet>
        <title>Panel | Marianne Houses</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <Routes>
        <Route index element={<AdminLogin />} />
        <Route element={<RequireAdmin />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="nueva" element={<AdminPropertyEdit />} />
        </Route>
      </Routes>
    </>
  );
}
