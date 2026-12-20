const $ = id => document.getElementById(id);
const screens = document.querySelectorAll(".screen");
let currentUser = null;
let player = null;
let pendingEvent = false;
const defaultTheme = { top: "#000000", mid: "#000000", bottom: "#00ffff" };
function random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
function clamp(value) {
    return Math.max(0, Math.min(100, value));
}
function formatMoney(value) {
    return "$" + Math.round(value).toLocaleString();
}
function showScreen(id) {
    screens.forEach(screen => screen.style.display = "none");
    $(id).style.display = "block";
}
function getAccounts() {
    try {
        return JSON.parse(localStorage.getItem("lifeSimAccounts") || "{}");
    } catch {
        return {};
    }
}
function saveAccounts(accounts) {
    localStorage.setItem("lifeSimAccounts", JSON.stringify(accounts));
}
function saveProgress() {
    if (!currentUser || !player) return;
    const accounts = getAccounts();
    if (!accounts[currentUser]) return;
    accounts[currentUser].game = player;
    saveAccounts(accounts);
}
function saveGame() {
    if (!player) return;
    saveProgress();
    alert("Game saved!");
}
function normalizePlayer() {
    player.completedDegrees ||= [];
    player.certifications ||= [];
    player.careerHistory ||= [];
    player.workExperience ||= 0;
    player.yearsWorked ||= 0;
    player.yearsAtJob ||= 0;
    player.educationProgram ||= null;
    player.educationProgress ||= 0;
    player.educationDuration ||= 0;
    player.educationCost ||= 0;
    player.educationMajor ||= null;
    player.degreeMajors ||= {};
    player.studentLoans ||= 0;
    player.scholarship ||= 0;
    player.medicalResidency ||= 0;
    player.careerLevel ||= 0;
    player.lastPromotionAge ??= -1;
    player.savings ||= 0;
    player.activitiesThisYear ||= 0;
    player.alive ??= true;
    player.eventState ||= null;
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
        normalizePlayer();
        if (!player.alive) {
            endLife();
            return;
        }
        restoreEvent();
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
        if (currentUser === username) {
            currentUser = null;
            player = null;
            pendingEvent = false;
            showScreen("loginScreen");
        }
        $("deleteUsernameInput").value = "";
        alert("Account deleted.");
    }
}
function clearAccounts() {
    if (confirm("Delete ALL accounts and saved games?")) {
        localStorage.removeItem("lifeSimAccounts");
        currentUser = null;
        player = null;
        pendingEvent = false;
        alert("All accounts deleted.");
        showScreen("loginScreen");
    }
}
function applyTheme(theme) {
    for (const key of ["top", "mid", "bottom"]) {
        const value = /^#[0-9a-f]{6}$/i.test(theme?.[key])
            ? theme[key]
            : defaultTheme[key];
        document.documentElement.style.setProperty(`--${key}-color`, value);
        $(`${key}ColorPicker`).value = value;
    }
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
let countries = [];
let countriesLoadingPromise = null;
async function loadCountries() {
    if (countries.length === 193) return countries;
    if (countriesLoadingPromise) return countriesLoadingPromise;
    countriesLoadingPromise = (async () => {
        try {
            const cached = localStorage.getItem("lifeSimCountries");
            if (cached) {
                const parsed = JSON.parse(cached);
                if (
                    Array.isArray(parsed) &&
                    parsed.length === 193 &&
                    parsed.every(name => typeof name === "string") &&
                    new Set(parsed).size === 193
                ) {
                    countries = parsed;
                    console.log("Loaded 193 countries from cache.");
                    return countries;
                }
            }
        } catch (error) {
            console.warn("Country cache unavailable:", error);
        }
        const response = await fetch(
            "https://restcountries.com/v3.1/all?fields=name,unMember"
        );
        if (!response.ok) {
            throw new Error(`Country API returned HTTP ${response.status}`);
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
            throw new Error("Invalid country API response.");
        }
        const loaded = [...new Set(
            data
                .filter(country =>
                    country.unMember === true &&
                    typeof country.name?.common === "string"
                )
                .map(country => country.name.common)
        )].sort((a, b) => a.localeCompare(b));
        if (loaded.length !== 193) {
            throw new Error(
                `Expected 193 UN member states, received ${loaded.length}.`
            );
        }
        countries = loaded;
        try {
            localStorage.setItem(
                "lifeSimCountries",
                JSON.stringify(countries)
            );
        } catch (error) {
            console.warn("Could not cache countries:", error);
        }
        console.log("Successfully loaded 193 UN member states.");
        return countries;
    })();
    try {
        return await countriesLoadingPromise;
    } finally {
        countriesLoadingPromise = null;
    }
}
async function startLife() {
    const name = $("characterName").value.trim();
    const gender = $("genderDropdown").value;
    let country = $("countryDropdown").value;
    const difficulty = $("difficultyDropdown").value;
    if (!name || gender === "Select" || country === "Select" || difficulty === "Select") {
        alert("Complete all character options.");
        return;
    }
    if (country === "Random") {
        try {
            const availableCountries = await loadCountries();
            if (availableCountries.length !== 193) {
                throw new Error("Country list is incomplete.");
            }
            country = availableCountries[random(0, availableCountries.length - 1)];
            console.log("Randomly selected country:", country);
        } catch (error) {
            console.error("Country selection failed:", error);
            alert("Unable to retrieve the 193 UN member states. Check your internet connection and try again.");
            return;
        }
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
        yearsAtJob: 0,
        workExperience: 0,
        activitiesThisYear: 0,
        alive: true,
        educationProgram: null,
        educationProgress: 0,
        educationDuration: 0,
        educationCost: 0,
        educationMajor: null,
        completedDegrees: [],
        degreeMajors: {},
        studentLoans: 0,
        scholarship: 0,
        medicalResidency: 0,
        certifications: [],
        careerHistory: [],
        careerLevel: 0,
        lastPromotionAge: -1,
        eventState: null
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
    $("educationStat").textContent = player.educationProgram
        ? `${player.education} (studying ${player.educationProgram})`
        : player.education;
}
const E = (minAge, maxAge, text, ...choices) => ({
    minAge,
    maxAge,
    text,
    choices: choices.map(choice => ({
        text: choice[0],
        ...choice[1]
    }))
});
const lifeEvents = [
    E(6, 12, "Your school is hosting a talent show!",
        ["Participate", { happiness: 10, intelligence: 3 }],
        ["Watch your friends", { happiness: 5 }],
        ["Stay home", { happiness: -3 }]
    ),
    E(6, 12, "You find a lost wallet at school.",
        ["Return it", { happiness: 10 }],
        ["Keep the money", { money: 100, happiness: -5 }],
        ["Give it to a teacher", { happiness: 5 }]
    ),
    E(6, 12, "Your parents offer an extracurricular activity.",
        ["Sports team", { health: 10, happiness: 5 }],
        ["Science club", { intelligence: 10 }],
        ["Art club", { happiness: 10, intelligence: 3 }]
    ),
    E(6, 12, "You have difficult homework.",
        ["Work hard", { intelligence: 8, happiness: -3 }],
        ["Ask for help", { intelligence: 5, happiness: 3 }],
        ["Skip it", { happiness: 5, intelligence: -5 }]
    ),
    E(6, 12, "Your family adopts a pet!",
        ["Care for it", { happiness: 12 }],
        ["Play with it", { happiness: 8 }],
        ["Ignore it", { happiness: -5 }]
    ),
    E(6, 12, "A school competition is coming up.",
        ["Enter", { intelligence: 8, happiness: 5 }],
        ["Practice", { intelligence: 6 }],
        ["Decline", { happiness: -2 }]
    ),
    E(13, 17, "You have an important exam tomorrow.",
        ["Study all night", { intelligence: 12, health: -5 }],
        ["Study normally", { intelligence: 7 }],
        ["Do not study", { intelligence: -8, happiness: 5 }]
    ),
    E(13, 17, "Your friends invite you to a party.",
        ["Attend", { happiness: 12 }],
        ["Study", { intelligence: 8, happiness: -3 }],
        ["Family time", { happiness: 6 }]
    ),
    E(13, 17, "You are offered occasional paid work.",
        ["Accept", { money: 1500, happiness: -3 }],
        ["Focus on school", { intelligence: 7 }],
        ["Decline", { happiness: 3 }]
    ),
    E(13, 17, "A school sports team is recruiting.",
        ["Join", { health: 12, happiness: 6 }],
        ["Focus on academics", { intelligence: 10 }],
        ["Decline", { happiness: -2 }]
    ),
    E(13, 17, "You struggle in a difficult class.",
        ["Tutoring ($100)", { money: -100, intelligence: 12 }],
        ["Study independently", { intelligence: 7 }],
        ["Give up", { intelligence: -8, happiness: -5 }]
    ),
    E(13, 17, "You receive $500 for your birthday!",
        ["Save it", { money: 500 }],
        ["Spend some", { money: 250, happiness: 10 }],
        ["Buy a gift", { happiness: 15 }]
    ),
    E(18, 29, "A short-term job opportunity appears.",
        ["Accept", { money: 3000, happiness: 5 }],
        ["Negotiate", { money: 1500, intelligence: 5 }],
        ["Decline", { happiness: -3 }]
    ),
    E(18, 29, "Your friends invite you on vacation.",
        ["Go ($1500)", { money: -1500, happiness: 20 }],
        ["Short trip ($500)", { money: -500, happiness: 10 }],
        ["Stay home", { happiness: -3 }]
    ),
    E(18, 29, "You could start a small business.",
        ["Launch ($2000)", { money: -2000, intelligence: 12 }],
        ["Research", { intelligence: 8 }],
        ["Wait", { happiness: 2 }]
    ),
    E(18, 29, "A scholarship competition opens.",
        ["Apply", { intelligence: 10, money: 2000 }],
        ["Focus on work", { money: 1000 }],
        ["Ignore it", { happiness: -3 }]
    ),
    E(18, 29, "Your car needs repairs.",
        ["Repair ($1200)", { money: -1200, happiness: 3 }],
        ["Public transport", { happiness: -5 }],
        ["Delay", { happiness: -10 }]
    ),
    E(18, 29, "An internship is available.",
        ["Accept", { intelligence: 12, money: 500 }],
        ["Current job", { money: 1000 }],
        ["Decline", { happiness: 2 }]
    ),
    E(30, 49, "You receive a one-time performance bonus offer.",
        ["Accept", { money: 10000, happiness: -5 }],
        ["Negotiate", { money: 5000, happiness: 5 }],
        ["Decline", { happiness: 8 }]
    ),
    E(30, 49, "You could make a down payment on a home.",
        ["Pay ($20000)", { money: -20000, happiness: 15 }],
        ["Keep renting", { happiness: 3 }],
        ["Save", { intelligence: 3 }]
    ),
    E(30, 49, "Your family wants a vacation.",
        ["Luxury ($5000)", { money: -5000, happiness: 25 }],
        ["Budget ($1000)", { money: -1000, happiness: 12 }],
        ["Stay home", { happiness: -5 }]
    ),
    E(30, 49, "Work is stressful.",
        ["Time off ($1000)", { money: -1000, happiness: 15 }],
        ["Exercise", { health: 10, happiness: 5 }],
        ["Ignore it", { health: -8, happiness: -10 }]
    ),
    E(30, 49, "You receive an unexpected bonus!",
        ["Save", { money: 5000 }],
        ["Spend half", { money: 2500, happiness: 12 }],
        ["Donate", { happiness: 20 }]
    ),
    E(30, 49, "You could take continuing education.",
        ["Classes ($3000)", { money: -3000, intelligence: 15 }],
        ["Online ($500)", { money: -500, intelligence: 8 }],
        ["Decline", { happiness: 2 }]
    ),
    E(50, 64, "You think about retirement savings.",
        ["Save more", { money: 5000, happiness: -3 }],
        ["Enjoy life ($2000)", { money: -2000, happiness: 15 }],
        ["Extra work", { money: 3000 }]
    ),
    E(50, 64, "Your doctor recommends healthier habits.",
        ["Exercise", { health: 15, happiness: 5 }],
        ["Improve diet", { health: 10 }],
        ["Ignore advice", { health: -10 }]
    ),
    E(50, 64, "You could mentor someone.",
        ["Mentor", { happiness: 12, intelligence: 5 }],
        ["Occasional advice", { happiness: 5 }],
        ["Decline", { happiness: -2 }]
    ),
    E(50, 64, "You receive an inheritance.",
        ["Save", { money: 20000 }],
        ["Spend some", { money: 10000, happiness: 15 }],
        ["Donate", { happiness: 25 }]
    ),
    E(65, 119, "You consider retirement.",
        ["Relax", { happiness: 15 }],
        ["Keep working", { money: 5000, health: -3 }],
        ["Volunteer", { happiness: 12, intelligence: 3 }]
    ),
    E(65, 119, "Your family invites you to a reunion.",
        ["Attend", { happiness: 20 }],
        ["Gift ($500)", { money: -500, happiness: 8 }],
        ["Decline", { happiness: -8 }]
    ),
    E(65, 119, "You discover a new hobby.",
        ["Gardening", { health: 8, happiness: 10 }],
        ["Reading", { intelligence: 8, happiness: 5 }],
        ["Travel ($2000)", { money: -2000, happiness: 20 }]
    ),
    E(65, 119, "A free community health program opens.",
        ["Participate", { health: 12, happiness: 5 }],
        ["Sometimes", { health: 5 }],
        ["Decline", { happiness: -2 }]
    ),
    E(65, 119, "You reflect on your life.",
        ["Celebrate ($1000)", { money: -1000, happiness: 20 }],
        ["Write memoir", { intelligence: 8, happiness: 10 }],
        ["Quiet day", { happiness: 5 }]
    )
];
function restoreEvent() {
    pendingEvent = false;
    if (player.eventState?.index >= 0) {
        const event = lifeEvents[player.eventState.index];
        if (event) {
            renderEvent(event);
            return;
        }
    }
    $("eventDescription").textContent = player.age < 6
        ? `You are now ${player.age} years old!`
        : "Choose Age Up to continue your life.";
    $("eventChoices").innerHTML = "";
}
function renderEvent(event) {
    pendingEvent = true;
    $("eventDescription").textContent = event.text;
    $("eventChoices").innerHTML = "";
    event.choices.forEach(choice => {
        const button = document.createElement("button");
        button.textContent = choice.text;
        button.addEventListener("click", () => {
            if (choice.money < 0 && player.money + choice.money < 0) {
                alert("You do not have enough money.");
                return;
            }
            for (const [key, value] of Object.entries(choice)) {
                if (key === "text") continue;
                if (key === "money") {
                    player.money += value;
                } else {
                    player[key] = clamp(player[key] + value);
                }
            }
            pendingEvent = false;
            player.eventState = null;
            $("eventDescription").textContent = `You chose: ${choice.text}`;
            $("eventChoices").innerHTML = "";
            updateStats();
            saveProgress();
        });
        $("eventChoices").appendChild(button);
    });
}
function generateLifeEvent() {
    if (player.age < 6) {
        player.eventState = null;
        pendingEvent = false;
        $("eventDescription").textContent = `You are now ${player.age} years old!`;
        $("eventChoices").innerHTML = "";
        return;
    }
    const available = lifeEvents
        .map((event, index) => ({ event, index }))
        .filter(item =>
            player.age >= item.event.minAge &&
            player.age <= item.event.maxAge
        );
    if (!available.length) {
        pendingEvent = false;
        player.eventState = null;
        $("eventDescription").textContent = "Another year has passed.";
        $("eventChoices").innerHTML = "";
        return;
    }
    const chosen = available[random(0, available.length - 1)];
    player.eventState = { index: chosen.index };
    renderEvent(chosen.event);
}
const majors = [
    "General Studies",
    "Business",
    "Computer Science",
    "Engineering",
    "Biology",
    "Nursing",
    "Accounting",
    "Education",
    "Psychology"
];
const educationPrograms = [
    {
        name: "Associate Degree",
        duration: 2,
        cost: 6000,
        minAge: 18,
        requirement: "High School Graduate",
        intelligence: 10
    },
    {
        name: "Bachelor's Degree",
        duration: 4,
        cost: 12000,
        minAge: 18,
        requirement: "High School Graduate",
        intelligence: 15
    },
    {
        name: "Master's Degree",
        duration: 2,
        cost: 15000,
        minAge: 20,
        requirement: "Bachelor's Degree",
        intelligence: 10
    },
    {
        name: "Medical Degree",
        duration: 4,
        cost: 30000,
        minAge: 22,
        requirement: "Bachelor's Degree",
        intelligence: 15
    },
    {
        name: "Doctoral Degree",
        duration: 5,
        cost: 20000,
        minAge: 22,
        requirement: "Bachelor's Degree",
        intelligence: 15
    }
];
function hasDegree(degree) {
    return degree === "None" ||
        (degree === "High School Graduate" && player.age >= 18) ||
        player.completedDegrees.includes(degree);
}
function startProgram(program, major) {
    if (player.educationProgram) {
        alert("Finish your current program first.");
        return;
    }
    if (player.age < program.minAge || !hasDegree(program.requirement)) {
        alert(`Requires ${program.requirement} and minimum age ${program.minAge}.`);
        return;
    }
    if (hasDegree(program.name)) {
        alert("You already hold this degree.");
        return;
    }
    if (
        program.name === "Medical Degree" &&
        player.degreeMajors["Bachelor's Degree"] !== "Biology"
    ) {
        alert("For this game, medical school requires a Biology bachelor's degree.");
        return;
    }
    player.educationProgram = program.name;
    player.educationMajor = major;
    player.educationProgress = 0;
    player.educationDuration = program.duration;
    player.educationCost = program.cost;
    player.scholarship = 0;
    alert(
        `Enrolled in ${program.name}${major ? " in " + major : ""}. ` +
        `Tuition is ${formatMoney(program.cost)} per year.`
    );
    saveProgress();
    closeMenu();
}
function progressEducation() {
    if (!player.educationProgram) return;
    const cost = Math.max(0, player.educationCost - player.scholarship);
    if (player.money < cost) {
        const shortage = cost - player.money;
        player.studentLoans += shortage;
        player.money = 0;
    } else {
        player.money -= cost;
    }
    player.educationProgress++;
    if (player.educationProgress >= player.educationDuration) {
        const program = educationPrograms.find(
            item => item.name === player.educationProgram
        );
        player.completedDegrees.push(program.name);
        player.degreeMajors[program.name] = player.educationMajor;
        player.education = program.name;
        player.intelligence = clamp(
            player.intelligence + program.intelligence
        );
        alert(
            `Graduated: ${program.name}` +
            `${player.educationMajor ? " in " + player.educationMajor : ""}!`
        );
        player.educationProgram = null;
        player.educationMajor = null;
        player.educationProgress = 0;
        player.educationDuration = 0;
        player.educationCost = 0;
        player.scholarship = 0;
    }
}
function obtainCertification(name, cost, eligible) {
    if (player.certifications.includes(name)) {
        alert("Already licensed.");
        return;
    }
    if (!eligible()) {
        alert("You have not met the education or training requirements.");
        return;
    }
    if (player.money < cost) {
        alert("Not enough money.");
        return;
    }
    player.money -= cost;
    player.certifications.push(name);
    alert(`You earned your ${name}!`);
    updateStats();
    saveProgress();
    closeMenu();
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
    } else if (player.educationProgram) {
        options.push({
            text: `View ${player.educationProgram} (${player.educationProgress}/${player.educationDuration} years)`,
            action: () => {
                alert(
                    `Major: ${player.educationMajor || "N/A"}\n` +
                    `Tuition: ${formatMoney(player.educationCost)}/year\n` +
                    `Scholarship: ${formatMoney(player.scholarship)}/year\n` +
                    `Loans: ${formatMoney(player.studentLoans)}`
                );
            }
        });
        options.push({
            text: "Apply for annual scholarship",
            action: () => {
                if (player.scholarship > 0) {
                    alert("You already have a scholarship for this program.");
                    return;
                }
                const award = player.intelligence >= 75
                    ? random(2000, 8000)
                    : random(0, 4000);
                player.scholarship = Math.min(player.educationCost, award);
                alert(
                    `Scholarship awarded: ${formatMoney(player.scholarship)} per year.`
                );
                saveProgress();
                closeMenu();
            }
        });
        options.push({
            text: "Withdraw from program",
            action: () => {
                if (!confirm("Leave your current program? Completed years will be lost.")) {
                    return;
                }
                player.educationProgram = null;
                player.educationMajor = null;
                player.educationProgress = 0;
                player.scholarship = 0;
                saveProgress();
                closeMenu();
            }
        });
    } else {
        for (const program of educationPrograms) {
            let availableMajors;
            if (program.name === "Medical Degree") {
                availableMajors = ["Medicine"];
            } else if (program.name === "Doctoral Degree") {
                availableMajors = ["Biology", "Engineering", "Psychology"];
            } else if (program.name === "Master's Degree") {
                availableMajors = [
                    "Business",
                    "Computer Science",
                    "Engineering",
                    "Education",
                    "Psychology"
                ];
            } else {
                availableMajors = majors;
            }
            for (const major of availableMajors) {
                options.push({
                    text: `${program.name} - ${major} (${program.duration} years, ${formatMoney(program.cost)}/year)`,
                    action: () => startProgram(program, major)
                });
            }
        }
    }
    if (player.age >= 18) {
        options.push({
            text: `View student loans: ${formatMoney(player.studentLoans)}`,
            action: () => {
                alert(
                    `Outstanding student loans: ${formatMoney(player.studentLoans)}. ` +
                    "Interest accrues at 4% annually."
                );
            }
        });
        options.push({
            text: "Repay $1,000 in student loans",
            action: () => {
                const amount = Math.min(1000, player.studentLoans);
                if (!amount) {
                    alert("No outstanding loans.");
                    return;
                }
                if (player.money < amount) {
                    alert("Not enough cash.");
                    return;
                }
                player.money -= amount;
                player.studentLoans -= amount;
                updateStats();
                saveProgress();
                closeMenu();
            }
        });
        options.push({
            text: "Take RN licensing exam ($500)",
            action: () => {
                obtainCertification("RN License", 500, () =>
                    (
                        hasDegree("Associate Degree") &&
                        player.degreeMajors["Associate Degree"] === "Nursing"
                    ) || (
                        hasDegree("Bachelor's Degree") &&
                        player.degreeMajors["Bachelor's Degree"] === "Nursing"
                    )
                );
            }
        });
        options.push({
            text: "Complete medical licensing exam ($1000)",
            action: () => {
                obtainCertification("Medical License", 1000, () =>
                    hasDegree("Medical Degree") &&
                    player.medicalResidency >= 3
                );
            }
        });
    }
    openMenu("Education", options);
}
const jobs = [
    {
        name: "Fast Food Worker",
        salary: 22000,
        minAge: 16,
        intelligence: 0,
        education: "None",
        experience: 0
    },
    {
        name: "Cashier",
        salary: 28000,
        minAge: 16,
        intelligence: 0,
        education: "None",
        experience: 0
    },
    {
        name: "Retail Supervisor",
        salary: 42000,
        minAge: 18,
        intelligence: 35,
        education: "None",
        experience: 2
    },
    {
        name: "Office Administrator",
        salary: 45000,
        minAge: 18,
        intelligence: 40,
        education: "High School Graduate",
        experience: 0
    },
    {
        name: "Electrician Apprentice",
        salary: 35000,
        minAge: 18,
        intelligence: 40,
        education: "High School Graduate",
        experience: 0
    },
    {
        name: "Electrician",
        salary: 65000,
        minAge: 22,
        intelligence: 50,
        education: "High School Graduate",
        experience: 4,
        priorJob: "Electrician Apprentice"
    },
    {
        name: "Registered Nurse",
        salary: 80000,
        minAge: 20,
        intelligence: 65,
        education: "Associate Degree",
        major: "Nursing",
        experience: 0,
        certification: "RN License"
    },
    {
        name: "Accountant",
        salary: 70000,
        minAge: 22,
        intelligence: 65,
        education: "Bachelor's Degree",
        major: "Accounting",
        experience: 0
    },
    {
        name: "Software Developer",
        salary: 95000,
        minAge: 22,
        intelligence: 70,
        education: "Bachelor's Degree",
        major: "Computer Science",
        experience: 0
    },
    {
        name: "Mechanical Engineer",
        salary: 90000,
        minAge: 22,
        intelligence: 75,
        education: "Bachelor's Degree",
        major: "Engineering",
        experience: 0
    },
    {
        name: "Engineering Manager",
        salary: 145000,
        minAge: 28,
        intelligence: 80,
        education: "Bachelor's Degree",
        major: "Engineering",
        experience: 6,
        priorJob: "Mechanical Engineer"
    },
    {
        name: "Medical Resident",
        salary: 70000,
        minAge: 26,
        intelligence: 85,
        education: "Medical Degree",
        experience: 0
    },
    {
        name: "Physician",
        salary: 220000,
        minAge: 29,
        intelligence: 90,
        education: "Medical Degree",
        experience: 3,
        certification: "Medical License",
        residency: 3
    },
    {
        name: "Research Scientist",
        salary: 110000,
        minAge: 27,
        intelligence: 85,
        education: "Doctoral Degree",
        experience: 0
    },
    {
        name: "Chief Executive Officer",
        salary: 250000,
        minAge: 35,
        intelligence: 90,
        education: "Bachelor's Degree",
        major: "Business",
        experience: 12,
        priorJob: "Retail Supervisor"
    }
];
function careerMenu() {
    if (player.age < 16) {
        alert("You must be at least 16 to work.");
        return;
    }
    const options = jobs.map(job => ({
        text: `${job.name} (${formatMoney(job.salary)}/year)`,
        action: () => {
            if (player.age < job.minAge) {
                alert(`Minimum age: ${job.minAge}.`);
                return;
            }
            if (player.intelligence < job.intelligence) {
                alert(`Need ${job.intelligence} intelligence.`);
                return;
            }
            if (!hasDegree(job.education)) {
                alert(`Requires ${job.education}.`);
                return;
            }
            if (
                job.major &&
                player.degreeMajors[job.education] !== job.major
            ) {
                alert(`Requires a ${job.major} major.`);
                return;
            }
            if (player.workExperience < job.experience) {
                alert(`Requires ${job.experience} years of work experience.`);
                return;
            }
            if (
                job.priorJob &&
                !player.careerHistory.some(
                    entry => entry.job === job.priorJob
                )
            ) {
                alert(`Requires previous experience as ${job.priorJob}.`);
                return;
            }
            if (
                job.certification &&
                !player.certifications.includes(job.certification)
            ) {
                alert(`Requires ${job.certification}.`);
                return;
            }
            if (
                job.residency &&
                player.medicalResidency < job.residency
            ) {
                alert(`Requires ${job.residency} years of residency.`);
                return;
            }
            player.career = job.name;
            player.salary = job.salary;
            player.yearsAtJob = 0;
            player.careerLevel = 1;
            player.careerHistory.push({
                job: job.name,
                startedAt: player.age
            });
            alert(`Hired as ${job.name}!`);
            updateStats();
            saveProgress();
            closeMenu();
        }
    }));
    options.push({
        text: "Request Promotion",
        action: () => {
            if (player.career === "Unemployed") {
                alert("You are unemployed.");
                return;
            }
            if (player.yearsAtJob < 2) {
                alert("Work at this job for at least 2 years.");
                return;
            }
            if (player.lastPromotionAge === player.age) {
                alert("You already requested a promotion this year.");
                return;
            }
            player.lastPromotionAge = player.age;
            const promotionChance = Math.min(
                80,
                30 + player.intelligence / 3 + player.yearsAtJob * 3
            );
            if (random(1, 100) <= promotionChance) {
                const raise = Math.round(player.salary * 0.1);
                player.salary += raise;
                player.careerLevel++;
                alert(`Promotion approved! Raise: ${formatMoney(raise)}.`);
            } else {
                alert("Promotion denied this year.");
            }
            updateStats();
            saveProgress();
            closeMenu();
        }
    });
    options.push({
        text: "Quit Job",
        action: () => {
            player.career = "Unemployed";
            player.salary = 0;
            player.yearsAtJob = 0;
            player.careerLevel = 0;
            updateStats();
            saveProgress();
            closeMenu();
        }
    });
    openMenu("Careers", options);
}
function ageUp() {
    if (!player || !player.alive) return;
    if (pendingEvent) {
        alert("Finish the current life event first.");
        return;
    }
    player.age++;
    player.activitiesThisYear = 0;
    if (player.age >= 6 && player.age <= 10) {
        player.education = "Elementary School";
        player.intelligence = clamp(
            player.intelligence + random(1, 3)
        );
    } else if (player.age >= 11 && player.age <= 13) {
        player.education = "Middle School";
        player.intelligence = clamp(
            player.intelligence + random(1, 3)
        );
    } else if (player.age >= 14 && player.age <= 17) {
        player.education = "High School";
        player.intelligence = clamp(
            player.intelligence + random(1, 4)
        );
    } else if (player.age === 18) {
        player.education = "High School Graduate";
    }
    if (player.age >= 16 && player.career !== "Unemployed") {
        player.money += player.salary;
        player.yearsWorked++;
        player.workExperience++;
        player.yearsAtJob++;
        if (player.career === "Medical Resident") {
            player.medicalResidency++;
        }
        if (Math.random() < 0.4) {
            player.salary = Math.round(player.salary * 1.03);
        }
    }
    progressEducation();
    if (player.studentLoans > 0) {
        player.studentLoans = Math.round(
            player.studentLoans * 1.04
        );
    }
    if (player.age >= 65) {
        player.health = clamp(
            player.health - random(2, 6)
        );
    } else if (player.age >= 40) {
        player.health = clamp(
            player.health - random(0, 3)
        );
    }
    player.happiness = clamp(
        player.happiness + random(-5, 3)
    );
    if (player.money < 0) {
        player.happiness = clamp(player.happiness - 5);
    }
    if (player.health <= 0 || player.age >= 120) {
        endLife();
        return;
    }
    if (player.age >= 75) {
        const deathChance = Math.min(
            0.8,
            (player.age - 74) * 0.015
        );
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
function financeMenu() {
    openMenu("Finances", [
        {
            text: "View Financial Information",
            action: () => {
                alert(
                    `Cash: ${formatMoney(player.money)}\n` +
                    `Savings: ${formatMoney(player.savings)}\n` +
                    `Annual Salary: ${formatMoney(player.salary)}\n` +
                    `Student Loans: ${formatMoney(player.studentLoans)}`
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
                const profit = random(-200, 400);
                player.money += 500 + profit;
                alert(
                    profit >= 0
                        ? `Your investment earned ${formatMoney(profit)}!`
                        : `Your investment lost ${formatMoney(-profit)}.`
                );
                updateStats();
                saveProgress();
            }
        }
    ]);
}
function relationshipsMenu() {
    const options = [
        {
            text: "Make Friends",
            action: () => {
                changeStat(
                    "happiness",
                    player.age < 13 ? 5 : 8
                );
                closeMenu();
            }
        }
    ];
    if (player.age < 13) {
        options.unshift({
            text: "Spend Time With Family",
            action: () => {
                changeStat("happiness", 8);
                closeMenu();
            }
        });
    } else {
        options.push({
            text: "Go on a Date ($100)",
            action: () => {
                if (player.money < 100) {
                    alert("Not enough money.");
                    return;
                }
                player.money -= 100;
                player.relationshipPoints += 15;
                player.happiness = clamp(
                    player.happiness + 10
                );
                if (player.relationshipPoints >= 50) {
                    player.relationship = "In a Relationship";
                }
                updateStats();
                saveProgress();
                closeMenu();
            }
        });
        options.push({
            text: "View Relationship Status",
            action: () => {
                alert(
                    `Status: ${player.relationship}\n` +
                    `Relationship Points: ${player.relationshipPoints}`
                );
            }
        });
    }
    openMenu("Relationships", options);
}
function activitiesMenu() {
    if (player.activitiesThisYear >= 3) {
        alert("You have reached your activity limit for this year.");
        return;
    }
    const activities = [
        {
            text: "Exercise",
            health: 10,
            happiness: 3,
            money: 0
        },
        {
            text: "Read a Book",
            intelligence: 6,
            happiness: 2,
            money: 0
        },
        {
            text: "Play Video Games",
            happiness: 10,
            health: -2,
            money: 0
        },
        {
            text: "Go Shopping ($200)",
            happiness: 12,
            money: -200
        },
        {
            text: "Go on Vacation ($2000)",
            happiness: 25,
            health: 5,
            money: -2000
        },
        {
            text: "Volunteer",
            happiness: 8,
            intelligence: 3,
            money: 0
        }
    ];
    openMenu(
        "Activities",
        activities.map(activity => ({
            text: activity.text,
            action: () => {
                if (player.activitiesThisYear >= 3) {
                    alert("You have reached your activity limit for this year.");
                    closeMenu();
                    return;
                }
                if (player.money + activity.money < 0) {
                    alert("Not enough money.");
                    return;
                }
                player.money += activity.money;
                for (const stat of [
                    "health",
                    "happiness",
                    "intelligence"
                ]) {
                    if (activity[stat]) {
                        player[stat] = clamp(
                            player[stat] + activity[stat]
                        );
                    }
                }
                player.activitiesThisYear++;
                updateStats();
                saveProgress();
                closeMenu();
            }
        }))
    );
}
function calculateScore() {
    const wealth = Math.max(
        0,
        player.money + player.savings - player.studentLoans
    );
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
    player.eventState = null;
    $("finalAge").textContent = player.age;
    $("finalMoney").textContent = (
        player.money +
        player.savings -
        player.studentLoans
    ).toLocaleString();
    $("finalCareer").textContent = player.career;
    $("finalHappiness").textContent = player.happiness;
    $("finalEducation").textContent = player.education;
    $("finalScore").textContent = calculateScore().toLocaleString();
    saveProgress();
    showScreen("scoreScreen");
}
function manuallyEndLife() {
    if (!player || !player.alive) return;
    if (confirm("Are you sure you want to end this life and view your final score?")) {
        endLife();
    }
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
    for (const id of [
        "genderDropdown",
        "countryDropdown",
        "difficultyDropdown"
    ]) {
        $(id).value = "Select";
    }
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
$("endLifeButton").addEventListener("click", manuallyEndLife);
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
let savedTheme = null;
try {
    savedTheme = JSON.parse(
        localStorage.getItem("lifeSimTheme") || "null"
    );
} catch {}
applyTheme(savedTheme || defaultTheme);
showScreen("loginScreen");