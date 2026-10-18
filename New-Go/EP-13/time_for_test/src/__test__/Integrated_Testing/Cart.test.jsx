import "vitest";
import "@testing-library/react"
import { expect, it, vi } from "vitest";
import MOCK_DATA from "../../Utils/Mock_Data.json"
import { act } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import RestaurantMenu from "../../Components/Pages/RestaurantMenu";
import ReduxStore from "../../Utils/ReduxStore";
import { BrowserRouter } from "react-router-dom";
import Header from "../../Components/Header";
import Cart from "../../Components/Pages/Cart";


globalThis.fetch = vi.fn(() =>
    Promise.resolve({
        json: () => Promise.resolve(MOCK_DATA)
    })
)

it("should check the control flow of the add items to cart in redux store", async () => {
    await act(async () => {
        render(
            <BrowserRouter>
                <Provider store={ReduxStore}>
                    <Header />
                    <RestaurantMenu></RestaurantMenu>
                    <Cart />
                </Provider>
            </BrowserRouter>
        )
    });

    const accordianButton = screen.getByRole("button", { name: /Recommended/i });
    fireEvent.click(accordianButton);

    expect(screen.getAllByTestId("foodItems").length).toBe(20);

    const addBtn = screen.getAllByRole("button", { name: "ADD" });

    fireEvent.click(addBtn[0]);

    expect(screen.getByRole("link", { name: /1.*Cart/ })).toBeInTheDocument();

    const cartItems = screen.getAllByTestId("cart-item");

    expect(cartItems.length).toBe(1);
});