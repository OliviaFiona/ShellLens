import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import Auth from "./components/Auth";
import AnalysisApp from "./AnalysisApp";
import ProtectedRoute from "./components/ProtectedRoute";
import ShareAccept from "./components/ShareAccept";
import { isAuthenticated } from "./lib/auth";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/auth" element={isAuthenticated() ? <Navigate to="/" /> : <Auth />} />
        <Route path="/share/:token" element={<ShareAccept />} />
        <Route path="/" element={<ProtectedRoute><AnalysisApp /></ProtectedRoute>} />
      </Routes>
    </HashRouter>
  );
}
