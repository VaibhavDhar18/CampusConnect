import { Contact } from "./models/Contact.js";
import { Opportunity } from "./models/Opportunity.js";
import { LostItem } from "./models/LostItem.js";

// Sample data so a fresh database isn't empty. All people, companies, emails and phone numbers are made up.

const CONTACTS = [
    { name: "Dr. Ananya Mehra", role: "Professor", department: "Computer Science", email: "a.mehra@campus.edu", phone: "0000-000-101", office: "B-204" },
    { name: "Dr. Rahul Verma", role: "Associate Professor", department: "Computer Science", email: "r.verma@campus.edu", phone: "0000-000-102", office: "B-210" },
    { name: "Prof. Kavita Rao", role: "Head of Department", department: "Mathematics", email: "k.rao@campus.edu", phone: "0000-000-103", office: "A-105" },
    { name: "Dr. Imran Shaikh", role: "Assistant Professor", department: "Mathematics", email: "i.shaikh@campus.edu", phone: "0000-000-104", office: "A-112" },
    { name: "Dr. Neha Kulkarni", role: "Professor", department: "Electronics", email: "n.kulkarni@campus.edu", phone: "0000-000-105", office: "C-301" },
    { name: "Mr. Arjun Nair", role: "Placement Officer", department: "Training & Placement", email: "placements@campus.edu", phone: "0000-000-106", office: "Admin Block, Room 12" },
    { name: "Ms. Priya Desai", role: "Counsellor", department: "Student Welfare", email: "counsellor@campus.edu", phone: "0000-000-107", office: "Student Centre" },
    { name: "Exam Cell", role: "Office", department: "Examinations", email: "exams@campus.edu", phone: "0000-000-108", office: "Admin Block, Room 4" },
    { name: "Library Desk", role: "Office", department: "Central Library", email: "library@campus.edu", phone: "0000-000-109", office: "Library, Ground Floor" },
    { name: "Hostel Warden", role: "Office", department: "Hostel", email: "warden@campus.edu", phone: "0000-000-110", office: "Hostel Block A" },
];

const OPPORTUNITIES = [
    { title: "Frontend Developer Intern", company: "Northwind Labs", category: "Internship", location: "Remote", pay: "₹15,000/month", deadline: new Date("2027-01-15"), description: "Build React screens for an internal dashboard. Six months, part-time during semester." },
    { title: "Data Analyst Intern", company: "Bluebird Analytics", category: "Internship", location: "Pune", pay: "₹12,000/month", deadline: new Date("2027-01-31"), description: "Clean data and build reports in SQL and Python for retail clients." },
    { title: "Cloud Support Intern", company: "Skyline Systems", category: "Internship", location: "Bengaluru", pay: "₹18,000/month", deadline: new Date("2027-02-10"), description: "Help customers set up servers and troubleshoot networking issues." },
    { title: "UI/UX Design Intern", company: "Pixel Orchard", category: "Internship", location: "Mumbai", pay: "₹10,000/month", deadline: new Date("2027-02-28"), description: "Design app screens in Figma and run usability tests with real users." },
    { title: "Software Engineer", company: "Kestrel Tech", category: "Placement", location: "Hyderabad", pay: "₹8 LPA", deadline: new Date("2027-01-20"), description: "Full-time role on a payments team. Open to final-year CSE and IT students." },
    { title: "Associate Consultant", company: "Lotus Consulting", category: "Placement", location: "Gurugram", pay: "₹6.5 LPA", deadline: new Date("2027-02-05"), description: "Work with clients on IT projects. Strong communication skills needed." },
    { title: "QA Engineer", company: "Ironleaf Software", category: "Placement", location: "Chennai", pay: "₹5 LPA", deadline: new Date("2027-02-20"), description: "Write automated tests for web and mobile apps." },
    { title: "Network Engineer", company: "Harbor Networks", category: "Placement", location: "Noida", pay: "₹6 LPA", deadline: new Date("2027-03-15"), description: "Configure and monitor campus and office networks for enterprise clients." },
];

// The sample posts that used to be hard-coded in the Lost & Found page.
const LOST_ITEMS = [
    { section: "lost", authorName: "Wolf Gupta", avatar: "/images/wolf.svg", image: "/images/earphone.svg", message: "Hey guys i have found this earphone! You can find me at the college SRS canteen.\n+91 00000 00000" },
    { section: "lost", authorName: "Shahrukh Khan", avatar: "/images/shahrukh.svg", image: "/images/tiffin.svg", message: "Hey guys i have found this tiffin! You can find me at the Mannat.\n+91 00000 00000" },
    { section: "found", authorName: "Salman Khan", avatar: "/images/salman.svg", message: "Hey guys i have found this earphone! You can find me at the college SRS canteen.\n+91 00000 00000" },
    { section: "found", authorName: "Archie Patel", avatar: "/images/archie.svg", message: "Hey guys i have lost my earphone elago light green color! You can reach me at the following number.\n+91 00000 00000" },
    { section: "found", authorName: "Rohit", avatar: "/images/rohit.svg", message: "Hey guys i have lost my tiffin wrapped in a black cloth! My absolute favourite food was there in it (Vadapav).You can reach me at the following number.\n+91 00000 00000" },
];

async function seedCollection(Model, docs) {
    if ((await Model.countDocuments()) === 0) {
        await Model.insertMany(docs);
    }
}

// Fills each collection only when it is empty, so real data is never overwritten.
export async function seedIfEmpty() {
    await seedCollection(Contact, CONTACTS);
    await seedCollection(Opportunity, OPPORTUNITIES);
    await seedCollection(LostItem, LOST_ITEMS);
}
