import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/navbar";

export default function AppLayout({ theme, setTheme }) {
    const location = useLocation();

    // Hide navbar on login/register
    const hideNavbarRoutes = ["/login", "/register"];
    const shouldHideNavbar = hideNavbarRoutes.includes(location.pathname);

    return (
        <>
            {!shouldHideNavbar && (
                <Navbar theme={theme} setTheme={setTheme} />
            )}
            <Outlet />
        </>
    );
}
