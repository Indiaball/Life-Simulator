const $ = id => document.getElementById(id);
const screens = document.querySelectorAll(".screen");
let currentUser = null;
let player = null;
let pendingEvent = false;
function showScreen(id) {
    screens.forEach(screen => screen.style.display = "none");
    $(id).style.display = "block";
}
function getAccounts() {
    return JSON.parse(localStorage.getItem("lifeSimAccounts") || "{}");
}
function saveAccounts(accounts) {
    localStorage.setItem("lifeSimAccounts", JSON.stringify(accounts));
}
function saveGame() {
    if (!currentUser || !player) return;
    const accounts = getAccounts();
    accounts[currentUser].game = player;
    saveAccounts(accounts);
    alert("Game saved!");
}
function saveProgress() {
    if (!currentUser || !player) return;
    const accounts = getAccounts();
    accounts[currentUser].game = player;
    saveAccounts(accounts);
}
function login() {
    const username = $("nameInput").value.trim();
    const password = $("passwordInput").value;
    if (!username || !password) {
        alert("Enter a username and password.");
        return;
    }
    const accounts = getAccounts();
    if (accounts[username]) {
        if (accounts[username].password !== password) {
            alert("Incorrect password.");
            return;
        }
    } else {
        accounts[username] = { password, game: null };
        saveAccounts(accounts);
        alert("Account created!");
    }
    currentUser = username;
    if (accounts[username].game) {
        player = accounts[username].game;
        pendingEvent = false;
        updateStats();
        showScreen("lifeScreen");
    } else {
        showScreen("gameScreen");
    }
}
function deleteAccount() {
    const username = $("deleteUsernameInput").value.trim();
    const accounts = getAccounts();
    if (!accounts[username]) {
        alert("Account not found.");
        return;
    }
    if (confirm(`Delete account "${username}"?`)) {
        delete accounts[username];
        saveAccounts(accounts);
        alert("Account deleted.");
        $("deleteUsernameInput").value = "";
    }
}
function clearAccounts() {
    if (confirm("Delete ALL accounts and saved games?")) {
        localStorage.removeItem("lifeSimAccounts");
        currentUser = null;
        player = null;
        alert("All accounts deleted.");
        showScreen("loginScreen");
    }
}
const defaultTheme = {
    top: "#000000",
    mid: "#000000",
    bottom: "#00ffff"
};
function applyTheme(theme) {
    document.documentElement.style.setProperty("--top-color", theme.top);
    document.documentElement.style.setProperty("--mid-color", theme.mid);
    document.documentElement.style.setProperty("--bottom-color", theme.bottom);
    $("topColorPicker").value = theme.top;
    $("midColorPicker").value = theme.mid;
    $("bottomColorPicker").value = theme.bottom;
}
function updateTheme() {
    const theme = {
        top: $("topColorPicker").value,
        mid: $("midColorPicker").value,
        bottom: $("bottomColorPicker").value
    };
    applyTheme(theme);
    localStorage.setItem("lifeSimTheme", JSON.stringify(theme));
}
function resetTheme() {
    applyTheme(defaultTheme);
    localStorage.setItem("lifeSimTheme", JSON.stringify(defaultTheme));
}
function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
function clamp(value) {
    return Math.max(0, Math.min(100, value));
}
function changeStat(stat, amount) {
    player[stat] = clamp(player[stat] + amount);
    updateStats();
    saveProgress();
}
function changeMoney(amount) {
    player.money += amount;
    updateStats();
    saveProgress();
}
function startLife() {
    const name = $("characterName").value.trim();
    const gender = $("genderDropdown").value;
    let country = $("countryDropdown").value;
    const difficulty = $("difficultyDropdown").value;
    if (!name || gender === "Select" || country === "Select" || difficulty === "Select") {
        alert("Complete all character options.");
        return;
    }
    if (country === "Random") {
        const countries = ["USA", "Canada", "UK", "India", "Australia"];
        country = countries[random(0, countries.length - 1)];
    }
    const startingMoney = {
        Easy: 5000,
        Normal: 1000,
        Hard: 100
    };
    player = {
        name,
        gender,
        country,
        difficulty,
        age: 0,
        health: 100,
        happiness: 100,
        intelligence: 50,
        money: startingMoney[difficulty],
        career: "Unemployed",
        salary: 0,
        education: "None",
        relationship: "Single",
        relationshipPoints: 0,
        savings: 0,
        yearsWorked: 0,
        activitiesThisYear: 0,
        alive: true
    };
    pendingEvent = false;
    $("eventDescription").textContent = `${name} was born in ${country}!`;
    $("eventChoices").innerHTML = "";
    updateStats();
    saveProgress();
    showScreen("lifeScreen");
}
function updateStats() {
    if (!player) return;
    $("playerName").textContent = player.name;
    $("ageStat").textContent = player.age;
    $("healthStat").textContent = player.health;
    $("happinessStat").textContent = player.happiness;
    $("intelligenceStat").textContent = player.intelligence;
    $("moneyStat").textContent = player.money.toLocaleString();
    $("careerStat").textContent = player.career;
    $("educationStat").textContent = player.education;
}
const lifeEvents = [
    {
        minAge: 0,
        maxAge: 12,
        text: "You found a new hobby. What do you want to try?",
        choices: [
            { text: "Reading", intelligence: 8, happiness: 2 },
            { text: "Sports", health: 8, happiness: 5 },
            { text: "Video Games", happiness: 10, intelligence: 2 }
        ]
    },
    {
        minAge: 6,
        maxAge: 18,
        text: "You have an important test tomorrow.",
        choices: [
            { text: "Study All Night", intelligence: 10, health: -5 },
            { text: "Study Normally", intelligence: 6, happiness: -2 },
            { text: "Don't Study", happiness: 5, intelligence: -5 }
        ]
    },
    {
        minAge: 13,
        maxAge: 25,
        text: "Your friends invite you on a weekend trip.",
        choices: [
            { text: "Go on the Trip ($200)", money: -200, happiness: 15 },
            { text: "Stay Home", happiness: -3, intelligence: 3 }
        ]
    },
    {
        minAge: 18,
        maxAge: 65,
        text: "You receive an unexpected job opportunity.",
        choices: [
            { text: "Accept the Opportunity", money: 1000, happiness: 5 },
            { text: "Decline", happiness: -2 }
        ]
    },
    {
        minAge: 18,
        maxAge: 100,
        text: "You have an unexpected expense.",
        choices: [
            { text: "Pay $500", money: -500, happiness: 3 },
            { text: "Delay Payment", happiness: -10 }
        ]
    },
    {
        minAge: 25,
        maxAge: 80,
        text: "You have an opportunity to invest in yourself.",
        choices: [
            { text: "Take a Course ($1000)", money: -1000, intelligence: 12 },
            { text: "Save Your Money", happiness: 2 }
        ]
    },
    {
        minAge: 30,
        maxAge: 100,
        text: "You are feeling stressed from everyday responsibilities.",
        choices: [
            { text: "Take a Vacation ($1500)", money: -1500, happiness: 20 },
            { text: "Exercise", health: 8, happiness: 5 },
            { text: "Ignore It", happiness: -10, health: -5 }
        ]
    },
    {
        minAge: 50,
        maxAge: 120,
        text: "You are thinking about your future.",
        choices: [
            { text: "Focus on Health", health: 10, happiness: 3 },
            { text: "Focus on Wealth", money: 2000, happiness: -5 },
            { text: "Spend Time With Family", happiness: 15 }
        ]
    }
];
function generateLifeEvent() {
    const available = lifeEvents.filter(event =>
        player.age >= event.minAge && player.age <= event.maxAge
    );
    if (available.length === 0) {
        $("eventDescription").textContent = "Another year has passed.";
        $("eventChoices").innerHTML = "";
        pendingEvent = false;
        return;
    }
    const event = available[random(0, available.length - 1)];
    pendingEvent = true;
    $("eventDescription").textContent = event.text;
    $("eventChoices").innerHTML = "";
    event.choices.forEach(choice => {
        const button = document.createElement("button");
        button.textContent = choice.text;
        button.addEventListener("click", () => {
            if (choice.money && player.money + choice.money < 0) {
                alert("You don't have enough money.");
                return;
            }
            Object.entries(choice).forEach(([key, value]) => {
                if (key === "text") return;
                if (key === "money") {
                    player.money += value;
                } else {
                    player[key] = clamp(player[key] + value);
                }
            });
            pendingEvent = false;
            $("eventDescription").textContent = `You chose: ${choice.text}`;
            $("eventChoices").innerHTML = "";
            updateStats();
            saveProgress();
        });
        $("eventChoices").appendChild(button);
    });
}
function ageUp() {
    if (!player || !player.alive) return;
    if (pendingEvent) {
        alert("Finish the current life event first.");
        return;
    }
    player.age++;
    player.activitiesThisYear = 0;
    if (player.age >= 6 && player.age < 18) {
        player.education = "School";
        player.intelligence = clamp(player.intelligence + random(1, 4));
    }
    if (player.age === 18 && player.education === "School") {
        player.education = "High School Graduate";
    }
    if (player.age >= 18 && player.career !== "Unemployed") {
        player.money += player.salary;
        player.yearsWorked++;
    }
    if (player.age >= 65) {
        player.health = clamp(player.health - random(2, 6));
    } else if (player.age >= 40) {
        player.health = clamp(player.health - random(0, 3));
    }
    player.happiness = clamp(player.happiness + random(-5, 3));
    if (player.money < 0) {
        player.happiness = clamp(player.happiness - 5);
    }
    if (player.health <= 0 || player.age >= 120) {
        endLife();
        return;
    }
    if (player.age >= 75) {
        const deathChance = Math.min(0.8, (player.age - 74) * 0.015);
        if (Math.random() < deathChance) {
            endLife();
            return;
        }
    }
    updateStats();
    generateLifeEvent();
    saveProgress();
}
function openMenu(title, options) {
    $("actionMenuTitle").textContent = title;
    $("actionMenuContent").innerHTML = "";
    options.forEach(option => {
        const button = document.createElement("button");
        button.textContent = option.text;
        button.addEventListener("click", option.action);
        $("actionMenuContent").appendChild(button);
    });
    $("actionMenu").style.display = "block";
}
function closeMenu() {
    $("actionMenu").style.display = "none";
}
function educationMenu() {
    const options = [];
    if (player.age < 18) {
        options.push({
            text: "Study (+5 Intelligence)",
            action: () => {
                changeStat("intelligence", 5);
                changeStat("happiness", -2);
                closeMenu();
            }
        });
    } else {
        options.push({
            text: "Attend College ($10,000)",
            action: () => {
                if (player.education === "College Graduate") {
                    alert("You already graduated from college.");
                    return;
                }
                if (player.money < 10000) {
                    alert("Not enough money.");
                    return;
                }
                player.money -= 10000;
                player.education = "College Graduate";
                player.intelligence = clamp(player.intelligence + 20);
                updateStats();
                saveProgress();
                closeMenu();
            }
        });
        options.push({
            text: "Take Online Course ($500)",
            action: () => {
                if (player.money < 500) {
                    alert("Not enough money.");
                    return;
                }
                player.money -= 500;
                player.intelligence = clamp(player.intelligence + 8);
                updateStats();
                saveProgress();
                closeMenu();
            }
        });
    }
    openMenu("Education", options);
}
const jobs = [
    { name: "Cashier", salary: 25000, intelligence: 0, college: false },
    { name: "Retail Manager", salary: 45000, intelligence: 40, college: false },
    { name: "Electrician", salary: 65000, intelligence: 55, college: false },
    { name: "Software Developer", salary: 95000, intelligence: 70, college: true },
    { name: "Engineer", salary: 105000, intelligence: 75, college: true },
    { name: "Doctor", salary: 200000, intelligence: 90, college: true },
    { name: "CEO", salary: 300000, intelligence: 95, college: true }
];
function careerMenu() {
    if (player.age < 16) {
        alert("You're too young to work.");
        return;
    }
    const options = jobs.map(job => ({
        text: `${job.name} ($${job.salary.toLocaleString()}/year)`,
        action: () => {
            if (player.intelligence < job.intelligence) {
                alert(`You need ${job.intelligence} intelligence.`);
                return;
            }
            if (job.college && player.education !== "College Graduate") {
                alert("You need a college degree.");
                return;
            }
            player.career = job.name;
            player.salary = job.salary;
            updateStats();
            saveProgress();
            closeMenu();
        }
    }));
    options.push({
        text: "Quit Job",
        action: () => {
            player.career = "Unemployed";
            player.salary = 0;
            updateStats();
            saveProgress();
            closeMenu();
        }
    });
    openMenu("Careers", options);
}
function financeMenu() {
    openMenu("Finances", [
        {
            text: "View Financial Information",
            action: () => {
                alert(
                    `Cash: $${player.money.toLocaleString()}\n` +
                    `Savings: $${player.savings.toLocaleString()}\n` +
                    `Annual Salary: $${player.salary.toLocaleString()}`
                );
            }
        },
        {
            text: "Deposit $1,000 Into Savings",
            action: () => {
                if (player.money < 1000) {
                    alert("Not enough money.");
                    return;
                }
                player.money -= 1000;
                player.savings += 1000;
                updateStats();
                saveProgress();
            }
        },
        {
            text: "Withdraw $1,000 From Savings",
            action: () => {
                if (player.savings < 1000) {
                    alert("Not enough savings.");
                    return;
                }
                player.savings -= 1000;
                player.money += 1000;
                updateStats();
                saveProgress();
            }
        },
        {
            text: "Invest $500",
            action: () => {
                if (player.money < 500) {
                    alert("Not enough money.");
                    return;
                }
                player.money -= 500;
                const result = random(-200, 400);
                player.money += 500 + result;
                alert(
                    result >= 0
                        ? `Your investment earned $${result}!`
                        : `Your investment lost $${Math.abs(result)}.`
                );
                updateStats();
                saveProgress();
            }
        }
    ]);
}
function relationshipsMenu() {
    if (player.age < 13) {
        openMenu("Relationships", [
            {
                text: "Spend Time With Family",
                action: () => {
                    changeStat("happiness", 8);
                    closeMenu();
                }
            },
            {
                text: "Make Friends",
                action: () => {
                    changeStat("happiness", 5);
                    closeMenu();
                }
            }
        ]);
        return;
    }
    openMenu("Relationships", [
        {
            text: "Make Friends",
            action: () => {
                changeStat("happiness", 8);
                closeMenu();
            }
        },
        {
            text: "Go on a Date ($100)",
            action: () => {
                if (player.money < 100) {
                    alert("Not enough money.");
                    return;
                }
                player.money -= 100;
                player.relationshipPoints += 15;
                player.happiness = clamp(player.happiness + 10);
                if (player.relationshipPoints >= 50) {
                    player.relationship = "In a Relationship";
                }
                updateStats();
                saveProgress();
                closeMenu();
            }
        },
        {
            text: "View Relationship Status",
            action: () => {
                alert(
                    `Status: ${player.relationship}\n` +
                    `Relationship Points: ${player.relationshipPoints}`
                );
            }
        }
    ]);
}
function activitiesMenu() {
    if (player.activitiesThisYear >= 3) {
        alert("You've reached your activity limit for this year.");
        return;
    }
    const activities = [
        { text: "Exercise", health: 10, happiness: 3, money: 0 },
        { text: "Read a Book", intelligence: 6, happiness: 2, money: 0 },
        { text: "Play Video Games", happiness: 10, health: -2, money: 0 },
        { text: "Go Shopping ($200)", happiness: 12, money: -200 },
        { text: "Go on Vacation ($2000)", happiness: 25, health: 5, money: -2000 },
        { text: "Volunteer", happiness: 8, intelligence: 3, money: 0 }
    ];
    openMenu("Activities", activities.map(activity => ({
        text: activity.text,
        action: () => {
            if (player.money + activity.money < 0) {
                alert("Not enough money.");
                return;
            }
            player.money += activity.money;
            if (activity.health) {
                player.health = clamp(player.health + activity.health);
            }
            if (activity.happiness) {
                player.happiness = clamp(player.happiness + activity.happiness);
            }
            if (activity.intelligence) {
                player.intelligence = clamp(player.intelligence + activity.intelligence);
            }
            player.activitiesThisYear++;
            updateStats();
            saveProgress();
            closeMenu();
        }
    })));
}
function calculateScore() {
    const wealth = Math.max(0, player.money + player.savings);
    return Math.round(
        player.age * 10 +
        player.happiness * 5 +
        player.intelligence * 5 +
        wealth / 100 +
        player.yearsWorked * 20
    );
}
function endLife() {
    player.alive = false;
    pendingEvent = false;
    $("finalAge").textContent = player.age;
    $("finalMoney").textContent =
        (player.money + player.savings).toLocaleString();
    $("finalCareer").textContent = player.career;
    $("finalHappiness").textContent = player.happiness;
    $("finalEducation").textContent = player.education;
    $("finalScore").textContent = calculateScore().toLocaleString();
    saveProgress();
    showScreen("scoreScreen");
}
function exitGame() {
    saveProgress();
    currentUser = null;
    player = null;
    pendingEvent = false;
    closeMenu();
    showScreen("loginScreen");
}
function newLife() {
    if (!currentUser) {
        showScreen("loginScreen");
        return;
    }
    player = null;
    pendingEvent = false;
    const accounts = getAccounts();
    accounts[currentUser].game = null;
    saveAccounts(accounts);
    $("characterName").value = "";
    $("genderDropdown").value = "Select";
    $("countryDropdown").value = "Select";
    $("difficultyDropdown").value = "Select";
    showScreen("gameScreen");
}
$("loginButton").addEventListener("click", login);
$("manageAccountsButton").addEventListener("click", () => {
    showScreen("accountManagementScreen");
});
$("deleteAccountButton").addEventListener("click", deleteAccount);
$("clearAccountsButton").addEventListener("click", clearAccounts);
$("backToLoginFromAccountMgmt").addEventListener("click", () => {
    showScreen("loginScreen");
});
$("themeColorButton").addEventListener("click", () => {
    $("themeColorMenu").style.display = "block";
});
$("closeThemeButton").addEventListener("click", () => {
    $("themeColorMenu").style.display = "none";
});
$("resetThemeButton").addEventListener("click", resetTheme);
["topColorPicker", "midColorPicker", "bottomColorPicker"].forEach(id => {
    $(id).addEventListener("input", updateTheme);
});
$("startLifeButton").addEventListener("click", startLife);
$("backButton").addEventListener("click", () => {
    showScreen("loginScreen");
});
$("ageUpButton").addEventListener("click", ageUp);
$("educationButton").addEventListener("click", educationMenu);
$("careerButton").addEventListener("click", careerMenu);
$("financeButton").addEventListener("click", financeMenu);
$("relationshipsButton").addEventListener("click", relationshipsMenu);
$("activitiesButton").addEventListener("click", activitiesMenu);
$("closeActionMenuButton").addEventListener("click", closeMenu);
$("saveGameButton").addEventListener("click", saveGame);
$("exitGameButton").addEventListener("click", exitGame);
$("backButton2").addEventListener("click", newLife);
$("returnToLoginButton").addEventListener("click", exitGame);
$("passwordInput").addEventListener("keydown", event => {
    if (event.key === "Enter") login();
});
const savedTheme = JSON.parse(
    localStorage.getItem("lifeSimTheme") || "null"
);
applyTheme(savedTheme || defaultTheme);
showScreen("loginScreen");