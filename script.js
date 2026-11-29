
var colors = [
    "#faf9f6",
    "#f5f2eb",
    "#f0f2ec",
    "#f6efed",
    "#eff2f5"
];

// Change the background color
function changeColor() {
    var random = Math.floor(Math.random() * colors.length);
    document.body.style.backgroundColor = colors[random];
}

// Change color when the page loads
changeColor();

// Change color when the title is clicked
var title = document.querySelector("#homepage-title");
title.addEventListener("click", changeColor);

title.tabIndex = 0;
title.addEventListener("keydown", function(event) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        changeColor();
    }
});

// Display today's date
var today = new Date();

document.querySelector("#date").textContent =
    today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
    });
