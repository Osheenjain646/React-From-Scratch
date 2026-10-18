import { useContext, useState } from "react";
import applyFilterAndSearch from "../../Utils/applyFilterAndSearch";
import UserContext from "../../Utils/UserContext";

const Restuarant_Search = ({ restuarantData, setFilteredRestuarantData }) => {

    const [filterBtn, setFilterBtn] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const UserInfo = useContext(UserContext);
    const { loggedInUser, setUserName } = UserInfo;

    return (
        <>
            <div className=" flex justify-center w-2/5 mx-auto my-5 gap-4 whitespace-nowrap">
                <input
                    type="text"
                    data-testid = "searchInput"
                    className="px-0.5 border border-black rounded-md outline-none focus-visible:ring-1 focus-visible:ring-black shadow-sm shadow-gray-400"
                    placeholder="Search for restuarant..."
                    value={searchQuery}
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                    }} />
                <button className="border px-1 w-18 rounded-md border-orange-500 font-bold bg-orange-500 text-white hover:bg-white hover:text-orange-500 cursor-pointer hover:transition-all hover:duration-500 hover:scale-105 "
                    onClick={() => {
                        applyFilterAndSearch(searchQuery, filterBtn, restuarantData, setFilteredRestuarantData);
                    }}
                >
                    Search
                </button>
                <button
                    className={`border px-1 w-35/100 rounded-md font-bold cursor-pointer hover:transition-all hover:duration-500 hover:scale-105 ${filterBtn ? "bg-white text-orange-500 border-orange-500" : "bg-orange-500 text-white border-orange-500 hover:bg-white hover:text-orange-500 hover:border-orange-500"}`}
                    onClick={() => {
                        setFilterBtn(!filterBtn);
                        applyFilterAndSearch(searchQuery, !filterBtn, restuarantData, setFilteredRestuarantData);
                    }}
                >
                    <span className="filter-icon">⭐</span>
                    {filterBtn ? "Top Rated (4.5+) ✕" : "Top Rated Restuarants"}
                </button>
                <div>
                    <label htmlFor="username">Username : </label>
                    <input
                        type="text"
                        className="border border-black mx-2"
                        value={loggedInUser}
                        onChange={(e) => setUserName(e.target.value)}
                    />
                </div>
            </div>
        </>
    );
};

export default Restuarant_Search;