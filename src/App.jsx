import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import ProtectedRoute, { GuestOnlyRoute } from './components/ProtectedRoute.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Login from './pages/Login.jsx'
import MyUseCases from './pages/MyUseCases.jsx'
import Review from './pages/Review.jsx'
import Signup from './pages/Signup.jsx'
import UseCaseForm from './pages/UseCaseForm.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<MyUseCases />} />
          <Route path="use-cases/new" element={<UseCaseForm />} />
          <Route path="use-cases/:id/edit" element={<UseCaseForm />} />
          <Route element={<ProtectedRoute managerOnly />}>
            <Route path="review" element={<Review />} />
            <Route path="dashboard" element={<Dashboard />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
