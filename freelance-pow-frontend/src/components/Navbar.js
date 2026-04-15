import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const role = localStorage.getItem("role");

  return (
    <div className="flex justify-between items-center px-10 py-4 bg-white shadow sticky top-0 z-50">

      <h1
        onClick={() => navigate("/")}
        className="text-2xl font-bold text-green-600 cursor-pointer"
      >
        Freelance<span className="text-black">POW</span>
      </h1>

      <div className="flex gap-6 items-center">
        <button onClick={() => navigate("/")}>Home</button>
        <button onClick={() => navigate("/users")}>Explore</button>

        {role === "admin" && (
          <button onClick={() => navigate("/admin")}>Admin</button>
        )}

        {localStorage.getItem("token") ? (
          <button onClick={() => navigate("/dashboard")} className="btn btn-primary">
            Dashboard
          </button>
        ) : (
          <>
            <button onClick={() => navigate("/login")} className="btn btn-primary">
              Login
            </button>
            <button onClick={() => navigate("/register")} className="btn btn-secondary">
              Join
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default Navbar;