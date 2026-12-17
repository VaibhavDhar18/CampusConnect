// The login page's look (logo and form on the left, blue picture panel on the right),
// shared by the Forgot password and Reset password pages.
export function AuthLayout({ title, children }) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-white font-sans">
            <div className="flex flex-col md:flex-row w-full max-w-5xl bg-white rounded-lg shadow-lg overflow-hidden">
                <div className="w-full md:w-1/2 p-8">
                    <div className="flex items-center gap-2 mb-6">
                        <img src="/images/logo.svg" alt="logo" className="h-10" />
                        <h1 className="text-3xl font-semibold text-blue-600">CampusConnect</h1>
                    </div>
                    <h2 className="text-lg text-center font-semibold text-green-600 mb-6">{title}</h2>
                    {children}
                </div>
                <div className="w-full md:w-1/2 bg-blue-600 flex items-center justify-center relative p-8">
                    <img src="/images/animation.svg" alt="" className="max-h-[400px] object-contain" />
                </div>
            </div>
        </div>
    );
}

export const inputClass =
    "w-full px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400";
export const buttonClass =
    "w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-full transition duration-300 disabled:opacity-60";
