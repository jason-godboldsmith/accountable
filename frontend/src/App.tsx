import { Routes, Route, Navigate } from "react-router-dom";
import Shell from "./components/Shell";
import Dashboard from "./pages/Dashboard";
import Pipeline from "./pages/Pipeline";
import Deals from "./pages/Deals";
import Contacts from "./pages/Contacts";
import Organizations from "./pages/Organizations";
import DealPage from "./pages/records/DealPage";
import ContactPage from "./pages/records/ContactPage";
import OrganizationPage from "./pages/records/OrganizationPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="deals" element={<Deals />} />
        <Route path="deals/:id" element={<DealPage />} />
        <Route path="contacts" element={<Contacts />} />
        <Route path="contacts/:id" element={<ContactPage />} />
        <Route path="organizations" element={<Organizations />} />
        <Route path="organizations/:id" element={<OrganizationPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
