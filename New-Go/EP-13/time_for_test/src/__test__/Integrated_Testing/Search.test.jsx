// To check for the intgrated flow between the searching of the
// text in the restaurant cards, and how according to it the flow
// of the application is working or not or basically what will be shown in the body of the application.

import { it, vi, expect } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import Body from "../../Components/Body";
import MOCK_DATA from "../../Utils/Test_Mock_Data/ResListMock_Data.json";
import { BrowserRouter } from "react-router-dom";


// fake fetch api call
globalThis.fetch = vi.fn(() => {
    return Promise.resolve({
        json: () => {
            return Promise.resolve(MOCK_DATA);
        }
    });
});

// Test for the change in the body after searching biryani in the search bar and onclick of the search button
it("should render the body component with search text to be biryani", async () => {
    await act(async () => {
        render(
            <BrowserRouter>
                <Body />
            </BrowserRouter>
        );
    })

    const cardsBeforeSearch = screen.getAllByTestId("resCard")

    expect(cardsBeforeSearch.length).toBe(8);

    const searchBtn = screen.getByRole("button", { name: "Search" });

    const searchInput = screen.getByTestId("searchInput");

    fireEvent.change(searchInput, { target: { value: "biryani" } });

    fireEvent.click(searchBtn);

    const cardsAfterSearch = screen.getAllByTestId("resCard");

    expect(cardsAfterSearch.length).toBe(4);
});

// Test for the change in the body on click of top rated restuarant button
it("should render the top rated restuarant for button click", async () => {
    await act(async () => {
        render(
            <BrowserRouter>
                <Body></Body>
            </BrowserRouter>
        )
    });

    const cardsBeforeButtonClick = screen.getAllByTestId("resCard");

    expect(cardsBeforeButtonClick.length).toBe(8);

    const TRRBtn = screen.getByRole("button", { name: /Top Rated Restuarants/i});

    fireEvent.click(TRRBtn);

    const cardsAfterButtonClick = screen.getAllByTestId("resCard");

    expect(cardsAfterButtonClick.length).toBe(3);
});