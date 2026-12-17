import {BrowserRouter, Route, Routes} from "react-router-dom";
import {Signup} from "./pages/signup.jsx";
import {Signin} from "./pages/signin.jsx";
import {Committee} from "./pages/committee.jsx";
import {About} from "./pages/about.jsx";
import {Dashboard} from "./pages/dashboard.jsx";
import {Blog} from "./pages/blogs.jsx";
import {Books} from "./pages/books.jsx";
import {LostAndFound} from "./pages/lostAfound.jsx";
import {Calendar} from "./pages/calendar.jsx";
import {Blog2} from "./pages/blogs2.jsx";
import {About2} from "./pages/about2.jsx";
import {Timetable} from "./pages/timetable.jsx";
import {Contacts} from "./pages/contacts.jsx";
import {Career} from "./pages/career.jsx";
import {ForgotPassword} from "./pages/forgotPassword.jsx";
import {ResetPassword} from "./pages/resetPassword.jsx";
import {ProtectedRoute, GuestOnlyRoute} from "./components/ProtectedRoute.jsx";

// Every page except sign-in, sign-up and the password-reset pages needs a login.
const PROTECTED_PAGES = [
    ["/dashboard", <Dashboard/>],
    ["/committee", <Committee/>],
    ["/about", <About/>],
    ["/about2", <About2/>],
    ["/blogs", <Blog/>],
    ["/blogs2", <Blog2/>],
    ["/books", <Books/>],
    ["/lostAfound", <LostAndFound/>],
    ["/calendar", <Calendar/>],
    ["/timetable", <Timetable/>],
    ["/contacts", <Contacts/>],
    ["/career", <Career/>],
];

export default function App(){
    return(
        <div>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<GuestOnlyRoute><Signin/></GuestOnlyRoute>} />
                    <Route path="/signin" element={<GuestOnlyRoute><Signin/></GuestOnlyRoute>}/>
                    <Route path="/signup" element={<Signup/>}/>
                    <Route path="/forgot-password" element={<GuestOnlyRoute><ForgotPassword/></GuestOnlyRoute>}/>
                    {/* Open to everyone: the emailed link must work even if someone is logged in on this browser. */}
                    <Route path="/reset-password" element={<ResetPassword/>}/>
                    {PROTECTED_PAGES.map(([path, page]) => (
                        <Route key={path} path={path} element={<ProtectedRoute>{page}</ProtectedRoute>}/>
                    ))}
                </Routes>
            </BrowserRouter>
        </div>
    )
}
