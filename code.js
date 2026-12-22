const $ = id => document.getElementById(id);
const screens = document.querySelectorAll(".screen");
let currentUser = null;
let player = null;
let pendingEvent = false;
const defaultTheme = { top: "#000000", mid: "#000000", bottom: "#00ffff" };
const countries = [
    "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina",
    "Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados",
    "Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana",
    "Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon",
    "Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo",
    "Costa Rica","Côte d'Ivoire","Croatia","Cuba","Cyprus","Czechia",
    "Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic",
    "Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia",
    "Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada",
    "Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India",
    "Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan",
    "Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho",
    "Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia",
    "Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia",
    "Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru",
    "Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea",
    "North Macedonia","Norway","Oman","Pakistan","Palau","Panama","Papua New Guinea","Paraguay",
    "Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda",
    "Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino",
    "São Tomé and Príncipe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone",
    "Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea",
    "South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria",
    "Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago",
    "Tunisia","Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates",
    "United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Venezuela","Vietnam",
    "Yemen", "Zambia","Zimbabwe"
].sort((a,b) => a.localeCompare(b));
function random(min,max) {
    return Math.floor(Math.random()*(max-min+1))+min;
}
function clamp(value) {
    return Math.max(0,Math.min(100,value));
}
function formatMoney(value) {
    return "$"+Math.round(value).toLocaleString();
}
function showScreen(id) {
    screens.forEach(screen => screen.style.display="none");
    const screen=$(id);
    if(screen) screen.style.display="block";
}
function getAccounts() {
    try {
        const accounts=JSON.parse(localStorage.getItem("lifeSimAccounts") || "{}");
        return accounts && typeof accounts==="object" && !Array.isArray(accounts) ? accounts : {};
    } catch {
        return {};
    }
}
function saveAccounts(accounts) {
    try {
        localStorage.setItem("lifeSimAccounts",JSON.stringify(accounts));
        return true;
    } catch(error) {
        console.error("Unable to save accounts:",error);
        alert("Unable to save progress.");
        return false;
    }
}
function saveProgress() {
    if(!currentUser || !player) return false;
    const accounts=getAccounts();
    if(!accounts[currentUser]) return false;
    accounts[currentUser].game=player;
    return saveAccounts(accounts);
}
function saveGame() {
    if(!player) return;
    if(saveProgress()) alert("Game saved!");
}
function normalizePlayer() {
    if(!player) return;
    player.completedDegrees ||= [];
    player.certifications ||= [];
    player.careerHistory ||= [];
    player.workExperience ??= 0;
    player.yearsWorked ??= 0;
    player.yearsAtJob ??= 0;
    player.educationProgram ??= null;
    player.educationProgress ??= 0;
    player.educationDuration ??= 0;
    player.educationCost ??= 0;
    player.educationMajor ??= null;
    player.degreeMajors ||= {};
    player.studentLoans ??= 0;
    player.scholarship ??= 0;
    player.medicalResidency ??= 0;
    player.careerLevel ??= 0;
    player.lastPromotionAge ??= -1;
    player.savings ??= 0;
    player.activitiesThisYear ??= 0;
    player.relationshipActionsThisYear ??= 0;
    player.investmentsThisYear ??= 0;
    player.lastScholarshipApplicationAge ??= -1;
    player.lastEducationStudyAge ??= -1;
    player.alive ??= true;
    player.eventState ??= null;
    player.delayedEvents ||= [];
    player.eventHistory ||= [];
    player.recentEventIndices ||= [];
    player.eventCounts ||= {};
    player.delayedEventCounts ||= {};
    player.activityHistory ||= {};
    player.businessStarted ??= false;
    player.reputation ??= 50;
    player.financialDiscipline ??= 50;
    player.relationship ??= "Single";
    player.relationshipPoints ??= 0;
    player.health ??= 100;
    player.happiness ??= 100;
    player.intelligence ??= 50;
    player.money ??= 0;
    player.salary ??= 0;
    player.education ??= "None";
    player.career ??= "Unemployed";
}
function login() {
    const username=$("nameInput").value.trim();
    const password=$("passwordInput").value;
    if(!username || !password) {
        alert("Enter a username and password.");
        return;
    }
    const accounts=getAccounts();
    if(accounts[username]) {
        if(accounts[username].password!==password) {
            alert("Incorrect password.");
            return;
        }
    } else {
        accounts[username]={password,game:null};
        if(!saveAccounts(accounts)) return;
        alert("Account created!");
    }
    currentUser=username;
    closeMenu();
    if(accounts[username].game) {
        player=accounts[username].game;
        normalizePlayer();
        if(!player.alive) {
            endLife();
            return;
        }
        restoreEvent();
        updateStats();
        showScreen("lifeScreen");
    } else {
        player=null;
        showScreen("gameScreen");
    }
}
function deleteAccount() {
    const username=$("deleteUsernameInput").value.trim();
    const accounts=getAccounts();
    if(!accounts[username]) {
        alert("Account not found.");
        return;
    }
    if(confirm(`Delete account "${username}"?`)) {
        delete accounts[username];
        if(!saveAccounts(accounts)) return;
        if(currentUser===username) {
            currentUser=null;
            player=null;
            pendingEvent=false;
            closeMenu();
            showScreen("loginScreen");
        }
        $("deleteUsernameInput").value="";
        alert("Account deleted.");
    }
}
function clearAccounts() {
    if(confirm("Delete ALL accounts and saved games?")) {
        localStorage.removeItem("lifeSimAccounts");
        currentUser=null;
        player=null;
        pendingEvent=false;
        closeMenu();
        alert("All accounts deleted.");
        showScreen("loginScreen");
    }
}
function applyTheme(theme) {
    for(const key of ["top","mid","bottom"]) {
        const value=/^#[0-9a-f]{6}$/i.test(theme?.[key]) ? theme[key] : defaultTheme[key];
        document.documentElement.style.setProperty(`--${key}-color`,value);
        $(`${key}ColorPicker`).value=value;
    }
}
function updateTheme() {
    const theme={
        top:$("topColorPicker").value,
        mid:$("midColorPicker").value,
        bottom:$("bottomColorPicker").value
    };
    applyTheme(theme);
    localStorage.setItem("lifeSimTheme",JSON.stringify(theme));
}
function resetTheme() {
    applyTheme(defaultTheme);
    localStorage.setItem("lifeSimTheme",JSON.stringify(defaultTheme));
}
function changeStat(stat,amount) {
    if(!player || !player.alive) return;
    player[stat]=clamp(player[stat]+amount);
    updateStats();
    saveProgress();
}
function changeMoney(amount) {
    if(!player || !player.alive) return;
    player.money+=amount;
    updateStats();
    saveProgress();
}
async function loadCountries() {
    if(countries.length!==193 || new Set(countries).size!==193) {
        throw new Error(`Invalid country list: ${countries.length} entries.`);
    }
    return countries;
}
async function startLife() {
    if(!currentUser) {
        showScreen("loginScreen");
        return;
    }
    const name=$("characterName").value.trim();
    const gender=$("genderDropdown").value;
    let country=$("countryDropdown").value;
    const difficulty=$("difficultyDropdown").value;
    if(!name || gender==="Select" || country==="Select" || difficulty==="Select") {
        alert("Complete all character options.");
        return;
    }
    if(country==="Random") {
        try {
            const available=await loadCountries();
            country=available[random(0,available.length-1)];
        } catch(error) {
            console.error(error);
            alert("The country list could not be loaded.");
            return;
        }
    }
    const startingMoney={Easy:5000,Normal:1000,Hard:100};
    player={
        name,gender,country,difficulty,
        age:0,health:100,happiness:100,intelligence:50,
        money:startingMoney[difficulty],
        career:"Unemployed",salary:0,education:"None",
        relationship:"Single",relationshipPoints:0,
        savings:0,yearsWorked:0,yearsAtJob:0,workExperience:0,
        activitiesThisYear:0,relationshipActionsThisYear:0,
        investmentsThisYear:0,lastScholarshipApplicationAge:-1,
        lastEducationStudyAge:-1,alive:true,
        educationProgram:null,educationProgress:0,
        educationDuration:0,educationCost:0,educationMajor:null,
        completedDegrees:[],degreeMajors:{},studentLoans:0,
        scholarship:0,medicalResidency:0,certifications:[],
        careerHistory:[],careerLevel:0,lastPromotionAge:-1,
        eventState:null,delayedEvents:[],eventHistory:[],
        recentEventIndices:[],eventCounts:{},delayedEventCounts:{},activityHistory:{},businessStarted:false,reputation:50,financialDiscipline:50
    };
    pendingEvent=false;
    closeMenu();
    $("eventDescription").textContent=`${name} was born in ${country}!`;
    $("eventChoices").innerHTML="";
    updateStats();
    saveProgress();
    showScreen("lifeScreen");
}
function updateStats() {
    if(!player) return;
    $("playerName").textContent=player.name;
    $("ageStat").textContent=player.age;
    $("healthStat").textContent=player.health;
    $("happinessStat").textContent=player.happiness;
    $("intelligenceStat").textContent=player.intelligence;
    $("moneyStat").textContent=player.money.toLocaleString();
    $("careerStat").textContent=player.career;
    $("educationStat").textContent=player.educationProgram ? `${player.education} (studying ${player.educationProgram})` : player.education;
}
const C=(text,effects={},options={})=>({text,effects,...options});
const E=(minAge,maxAge,text,choices)=>({minAge,maxAge,text,choices});
const S=(chance,stat,modifier,effects,failure,successText,failureText)=>({
    chance,stat,modifier,effects,failure,successText,failureText
});
const D=(years,type,chance=100)=>({years,type,chance});
const lifeEvents=[
    E(6,12,"Your teacher notices that you are struggling with mathematics.",[
        C("Ask for tutoring",{intelligence:2},{next:"Your teacher offers extra lessons after school.",followups:[
            C("Attend every week",{intelligence:5,happiness:-2},{delay:D(4,"academicSuccess",65)}),
            C("Attend occasionally",{intelligence:3}),
            C("Stop attending",{happiness:2,intelligence:-2})
        ]}),
        C("Study independently",{intelligence:1},{next:"An important mathematics test is approaching.",followups:[
            C("Prepare thoroughly",{intelligence:4,happiness:-2},{success:S(60,"intelligence",0.2,{intelligence:3,happiness:3},{happiness:-2},"Your preparation pays off.","The test is harder than expected.")}),
            C("Review briefly",{intelligence:2}),
            C("Skip preparation",{happiness:2,intelligence:-3})
        ]}),
        C("Ignore the problem",{intelligence:-2},{next:"Your report card shows declining grades.",followups:[
            C("Ask for help",{intelligence:3}),
            C("Continue ignoring it",{intelligence:-3},{delay:D(3,"academicStruggle",75)})
        ]})
    ]),
    E(6,12,"A classmate is frequently left out during recess.",[
        C("Invite them to play",{happiness:2,reputation:3},{next:"The classmate asks whether you want to become friends.",followups:[
            C("Become friends",{happiness:5,reputation:2},{delay:D(5,"childhoodFriend",70)}),
            C("Remain friendly classmates",{happiness:2})
        ]}),
        C("Tell a teacher",{reputation:2},{next:"The teacher organizes a group activity.",followups:[
            C("Participate",{happiness:4,reputation:2}),
            C("Stay quiet",{happiness:1})
        ]}),
        C("Stay out of it",{happiness:-1},{next:"You notice the classmate sitting alone again.",followups:[
            C("Approach them",{happiness:3,reputation:2}),
            C("Continue avoiding the situation",{happiness:-2})
        ]})
    ]),
    E(6,12,"Your school announces a science competition.",[
        C("Enter the competition",{intelligence:2},{next:"You have two weeks to prepare your project.",followups:[
            C("Practice extensively",{intelligence:4,happiness:-2},{success:S(40,"intelligence",0.3,{happiness:6,intelligence:3,reputation:4},{happiness:-2,intelligence:1},"Your project earns recognition.","You do not place, but gain experience."),delay:D(5,"scienceOpportunity",60)}),
            C("Prepare moderately",{intelligence:2},{success:S(30,"intelligence",0.2,{happiness:4,reputation:2},{happiness:-1},"Your project receives an award.","Your project does not place.")}),
            C("Withdraw",{happiness:-2})
        ]}),
        C("Help another student",{happiness:2},{next:"Your classmate suggests collaborating on a project.",followups:[
            C("Work together",{intelligence:3,happiness:3,reputation:2}),
            C("Work separately",{intelligence:2})
        ]}),
        C("Skip the competition",{happiness:1},{next:"Your teacher recommends joining the science club.",followups:[
            C("Join the club",{intelligence:3}),
            C("Decline",{happiness:1})
        ]})
    ]),
    E(6,12,"You are invited to join a youth sports team.",[
        C("Join the team",{health:3,happiness:2},{next:"Your coach asks you to practice twice each week.",followups:[
            C("Commit to practice",{health:5,happiness:-1},{delay:D(4,"sportsOpportunity",55)}),
            C("Practice occasionally",{health:2,happiness:2}),
            C("Leave the team",{happiness:-2})
        ]}),
        C("Try a different activity",{happiness:2},{next:"You can choose an art club or a reading group.",followups:[
            C("Join art club",{happiness:4,intelligence:2}),
            C("Join reading group",{intelligence:4,happiness:2})
        ]})
    ]),
    E(6,12,"Your family is planning a weekend outing.",[
        C("Suggest visiting a museum",{intelligence:1},{next:"The museum has an interactive exhibit.",followups:[
            C("Explore the exhibit",{intelligence:4,happiness:2}),
            C("Spend time with family",{happiness:5})
        ]}),
        C("Suggest a park",{happiness:2},{next:"You discover a walking trail.",followups:[
            C("Explore the trail",{health:4,happiness:2}),
            C("Have a picnic",{happiness:4})
        ]}),
        C("Stay home",{happiness:1},{next:"You have an afternoon to yourself.",followups:[
            C("Read",{intelligence:3}),
            C("Play games",{happiness:3})
        ]})
    ]),
    E(13,17,"You are struggling to balance schoolwork and extracurricular activities.",[
        C("Reduce extracurricular activities",{intelligence:2,happiness:-2},{next:"Your grades improve, but you miss spending time with friends.",followups:[
            C("Maintain your schedule",{intelligence:4,happiness:-2}),
            C("Make time for friends",{happiness:5,intelligence:-1})
        ]}),
        C("Create a weekly schedule",{intelligence:2},{next:"Your schedule leaves several free hours each week.",followups:[
            C("Use them for studying",{intelligence:4},{delay:D(3,"collegeScholarship",55)}),
            C("Use them for recreation",{happiness:5}),
            C("Split the time evenly",{intelligence:2,happiness:3})
        ]}),
        C("Continue without changes",{happiness:-3},{next:"You feel overwhelmed before an important exam.",followups:[
            C("Ask for support",{happiness:3,intelligence:2}),
            C("Ignore your workload",{health:-3,intelligence:-2})
        ]})
    ]),
    E(13,17,"A local organization offers a volunteer opportunity.",[
        C("Apply to volunteer",{happiness:2},{next:"You are accepted and asked to commit several hours each month.",followups:[
            C("Volunteer consistently",{happiness:4,intelligence:2,reputation:4},{delay:D(4,"volunteerReference",75)}),
            C("Volunteer occasionally",{happiness:3,reputation:1}),
            C("Withdraw",{happiness:-1})
        ]}),
        C("Find paid work instead",{money:200},{next:"Your employer offers additional weekend shifts.",followups:[
            C("Accept extra shifts",{money:500,happiness:-3}),
            C("Keep your schedule",{money:150,happiness:2})
        ]}),
        C("Focus on school",{intelligence:2},{next:"You have more time before your examinations.",followups:[
            C("Study consistently",{intelligence:4}),
            C("Relax",{happiness:4})
        ]})
    ]),
    E(13,17,"You are considering applying for a competitive academic program.",[
        C("Submit an application",{intelligence:1},{next:"The program requires an interview.",followups:[
            C("Prepare extensively",{intelligence:3,happiness:-2},{success:S(35,"intelligence",0.35,{intelligence:5,happiness:5,reputation:3},{happiness:-2},"You are accepted into the program.","Your application is unsuccessful."),delay:D(3,"academicNetwork",45)}),
            C("Attend without preparation",{},{success:S(25,"intelligence",0.15,{intelligence:3,happiness:4},{happiness:-3},"You are accepted.","You are not selected.")}),
            C("Withdraw",{happiness:-1})
        ]}),
        C("Focus on your current classes",{intelligence:2},{next:"Your teacher offers an independent project.",followups:[
            C("Complete the project",{intelligence:4,happiness:2}),
            C("Decline",{happiness:2})
        ]})
    ]),
    E(13,17,"Your school is organizing a community fundraiser.",[
        C("Help organize it",{reputation:2},{next:"The event needs additional volunteers.",followups:[
            C("Recruit classmates",{reputation:4,happiness:3}),
            C("Work independently",{intelligence:3,happiness:-1})
        ]}),
        C("Donate $50",{money:-50,reputation:2},{next:"The organizers thank you for contributing.",followups:[
            C("Attend the fundraiser",{happiness:4}),
            C("Continue with schoolwork",{intelligence:2})
        ]}),
        C("Do not participate",{},{next:"A friend asks whether you would help next time.",followups:[
            C("Agree",{reputation:2}),
            C("Decline",{happiness:1})
        ]})
    ]),
    E(18,29,"You receive an offer for an internship related to your interests.",[
        C("Accept the internship",{intelligence:2},{next:"Your supervisor assigns you a challenging project.",followups:[
            C("Take responsibility",{intelligence:3,happiness:-2},{success:S(45,"intelligence",0.25,{reputation:5,happiness:4,money:500},{happiness:-2},"You complete the project successfully.","The project encounters difficulties."),delay:D(3,"careerConnection",65)}),
            C("Work with a team",{intelligence:2,happiness:2,reputation:2}),
            C("Decline the project",{happiness:1,reputation:-2})
        ]}),
        C("Choose a paid job instead",{money:500},{next:"Your manager offers additional responsibilities.",followups:[
            C("Accept",{money:1000,intelligence:2}),
            C("Decline",{happiness:3})
        ]}),
        C("Continue searching",{happiness:-1},{next:"Another opportunity requires relocating.",followups:[
            C("Relocate",{money:-1000,intelligence:3},{delay:D(4,"careerOpportunity",50)}),
            C("Stay where you are",{happiness:2})
        ]})
    ]),
    E(18,29,"You are considering moving into your own apartment.",[
        C("Rent an apartment",{money:-1000,happiness:3},{next:"Your monthly expenses are higher than expected.",followups:[
            C("Create a budget",{financialDiscipline:5,intelligence:2}),
            C("Find a roommate",{money:500,happiness:-1}),
            C("Ignore the expenses",{money:-500,happiness:-3,financialDiscipline:-4},{delay:D(2,"financialDifficulty",70)})
        ]}),
        C("Stay with family",{happiness:-1},{next:"Your family encourages you to save for future housing.",followups:[
            C("Save consistently",{money:1000,financialDiscipline:5}),
            C("Spend more freely",{happiness:4,money:-300})
        ]}),
        C("Share an apartment",{money:-500},{next:"Your roommate proposes splitting household responsibilities.",followups:[
            C("Agree to a schedule",{happiness:3}),
            C("Avoid the discussion",{happiness:-3})
        ]})
    ]),
    E(18,29,"You are offered an opportunity to start a small business.",[
        C("Invest $2000",{money:-2000},{next:"Your business needs a marketing strategy.",followups:[
            C("Research your market",{intelligence:3},{success:S(30,"intelligence",0.3,{money:5000,happiness:6,reputation:3},{money:-500,happiness:-4},"Your business becomes profitable.","Sales are disappointing."),delay:D(4,"businessGrowth",45)}),
            C("Advertise aggressively ($500)",{money:-500},{success:S(40,"reputation",0.2,{money:3500,happiness:4},{happiness:-3},"Advertising attracts new customers.","Advertising produces little revenue.")}),
            C("Close the business",{happiness:-3})
        ]}),
        C("Research entrepreneurship",{intelligence:3},{next:"You discover a free business-development workshop.",followups:[
            C("Attend",{intelligence:4,reputation:2}),
            C("Decline",{happiness:1})
        ]})
    ]),
    E(18,29,"You are considering a professional certification.",[
        C("Enroll in training ($800)",{money:-800,intelligence:2},{next:"You must pass a final assessment.",followups:[
            C("Study extensively",{intelligence:3,happiness:-2},{success:S(55,"intelligence",0.25,{intelligence:4,reputation:3},{happiness:-2},"You pass the assessment.","You do not pass the assessment."),delay:D(3,"careerEducation",55)}),
            C("Prepare briefly",{intelligence:1},{success:S(30,"intelligence",0.15,{intelligence:3},{happiness:-2},"You pass.","You do not pass.")})
        ]}),
        C("Gain work experience",{intelligence:1},{next:"A colleague offers to mentor you.",followups:[
            C("Accept mentorship",{intelligence:4,reputation:2}),
            C("Continue independently",{intelligence:2})
        ]})
    ]),
    E(30,49,"Your employer offers you a leadership opportunity.",[
        C("Accept the position",{intelligence:2},{next:"Your team is struggling with an important project.",followups:[
            C("Support the team",{intelligence:3,happiness:2},{success:S(45,"intelligence",0.2,{money:2000,reputation:5},{happiness:-3},"Your team completes the project.","The project misses its targets."),delay:D(3,"leadershipSuccess",55)}),
            C("Work longer hours",{health:-4,money:1000},{success:S(50,"intelligence",0.15,{reputation:3},{happiness:-3},"Your additional work helps.","The extra hours do not resolve the problems.")}),
            C("Delegate everything",{happiness:2,reputation:-3})
        ]}),
        C("Remain in your current role",{happiness:3},{next:"Your manager asks whether you might reconsider next year.",followups:[
            C("Express interest",{reputation:2}),
            C("Decline permanently",{happiness:3})
        ]}),
        C("Negotiate compensation",{intelligence:1},{next:"Your employer reviews your salary request.",followups:[
            C("Present your achievements",{reputation:2},{success:S(35,"reputation",0.3,{money:3000,happiness:3},{happiness:-2},"Your employer approves a bonus.","Your request is declined.")}),
            C("Accept the original offer",{money:1000})
        ]})
    ]),
    E(30,49,"You are considering purchasing a home.",[
        C("Begin searching",{intelligence:1},{next:"You find a property requiring significant maintenance.",followups:[
            C("Purchase and renovate ($15000)",{money:-15000,happiness:5},{delay:D(5,"propertyInvestment",70)}),
            C("Continue searching",{intelligence:2}),
            C("Remain a renter",{happiness:1})
        ]}),
        C("Continue renting",{happiness:1},{next:"Your landlord announces a rent increase.",followups:[
            C("Negotiate",{intelligence:1},{success:S(35,"reputation",0.15,{money:500},{money:-300},"Your landlord agrees to a smaller increase.","Your landlord declines.")}),
            C("Move elsewhere ($1000)",{money:-1000,happiness:3})
        ]}),
        C("Focus on saving",{financialDiscipline:3},{next:"You decide how to manage your savings.",followups:[
            C("Maintain an emergency fund",{financialDiscipline:5},{delay:D(4,"financialSecurity",80)}),
            C("Spend on personal interests",{money:-500,happiness:4})
        ]})
    ]),
    E(30,49,"You are considering returning to school while working.",[
        C("Take evening classes",{money:-1500,intelligence:2},{next:"Your coursework becomes more demanding.",followups:[
            C("Study consistently",{intelligence:5,happiness:-3},{delay:D(3,"careerEducation",60)}),
            C("Reduce your course load",{intelligence:2,happiness:2}),
            C("Withdraw",{happiness:-2})
        ]}),
        C("Attend professional workshops",{money:-500,intelligence:2},{next:"You meet professionals in your field.",followups:[
            C("Build connections",{reputation:4},{delay:D(2,"careerConnection",45)}),
            C("Focus on learning",{intelligence:3})
        ]}),
        C("Continue working",{happiness:2},{next:"Your employer offers additional training.",followups:[
            C("Accept training",{intelligence:3,reputation:2}),
            C("Decline",{happiness:2})
        ]})
    ]),
    E(30,49,"You are reviewing your household finances.",[
        C("Build an emergency fund",{financialDiscipline:3},{next:"You decide how much spending to reduce.",followups:[
            C("Reduce unnecessary expenses",{financialDiscipline:5,happiness:-2},{delay:D(4,"financialSecurity",75)}),
            C("Make smaller adjustments",{financialDiscipline:2})
        ]}),
        C("Plan a family vacation",{happiness:2},{next:"You find several travel options.",followups:[
            C("Budget vacation ($1000)",{money:-1000,happiness:5}),
            C("Stay nearby ($300)",{money:-300,happiness:3}),
            C("Postpone the trip",{happiness:-1})
        ]})
    ]),
    E(50,64,"You are reviewing your retirement plans.",[
        C("Increase retirement savings",{money:-1000,financialDiscipline:3},{next:"You consider reducing discretionary spending.",followups:[
            C("Reduce spending",{financialDiscipline:5,happiness:-2},{delay:D(8,"retirementSecurity",80)}),
            C("Maintain spending",{happiness:3})
        ]}),
        C("Continue working",{money:1000},{next:"Your employer offers flexible working hours.",followups:[
            C("Accept flexible hours",{happiness:5,health:2}),
            C("Maintain full-time hours",{money:1000,happiness:-2})
        ]}),
        C("Prioritize personal interests",{happiness:4},{next:"You discover a local community organization.",followups:[
            C("Become involved",{happiness:5,reputation:3}),
            C("Participate occasionally",{happiness:3})
        ]})
    ]),
    E(50,64,"Your doctor recommends improving your long-term health habits.",[
        C("Begin regular exercise",{health:3},{next:"You are deciding how to maintain your routine.",followups:[
            C("Exercise consistently",{health:5,happiness:2},{delay:D(5,"healthyAging",75)}),
            C("Exercise occasionally",{health:2}),
            C("Stop exercising",{health:-2})
        ]}),
        C("Improve your diet",{health:2},{next:"You are considering changing your shopping habits.",followups:[
            C("Prepare balanced meals",{health:4,money:-200},{delay:D(4,"healthyAging",65)}),
            C("Make smaller changes",{health:2})
        ]}),
        C("Make no changes",{health:-2},{next:"You begin noticing reduced energy.",followups:[
            C("Reconsider your habits",{health:3}),
            C("Continue without changes",{health:-3})
        ]})
    ]),
    E(50,64,"A younger colleague asks you for career advice.",[
        C("Offer regular mentorship",{reputation:2},{next:"Your colleague asks for help preparing for an interview.",followups:[
            C("Help them practice",{happiness:4,reputation:3},{delay:D(4,"communityRecognition",50)}),
            C("Share general advice",{happiness:2})
        ]}),
        C("Offer occasional advice",{happiness:2},{next:"Your colleague thanks you.",followups:[
            C("Keep in touch",{reputation:2}),
            C("Focus on your own work",{intelligence:1})
        ]})
    ]),
    E(65,119,"You are considering how to spend your retirement.",[
        C("Volunteer in your community",{happiness:3},{next:"The organization asks you to mentor younger volunteers.",followups:[
            C("Become a mentor",{happiness:5,reputation:4},{delay:D(3,"communityRecognition",70)}),
            C("Continue volunteering",{happiness:3})
        ]}),
        C("Travel",{money:-1000},{next:"You are choosing between two vacations.",followups:[
            C("Relaxing vacation",{happiness:6,health:2}),
            C("Active vacation",{happiness:7,health:1})
        ]}),
        C("Spend time with family",{happiness:3},{next:"Your family invites you to a reunion.",followups:[
            C("Attend",{happiness:6,money:-300}),
            C("Organize a smaller gathering",{happiness:4,money:-100})
        ]})
    ]),
    E(65,119,"A community center offers classes for older adults.",[
        C("Join a technology class",{intelligence:2},{next:"The instructor assigns a project.",followups:[
            C("Complete the project",{intelligence:4,happiness:3}),
            C("Work with classmates",{intelligence:2,happiness:4})
        ]}),
        C("Join a fitness class",{health:2},{next:"You are invited to weekly sessions.",followups:[
            C("Attend regularly",{health:4,happiness:3},{delay:D(3,"healthyAging",60)}),
            C("Attend occasionally",{health:2})
        ]}),
        C("Decline",{happiness:1},{next:"A friend invites you to a social gathering.",followups:[
            C("Attend",{happiness:4}),
            C("Stay home",{happiness:1})
        ]})
    ])
];
const delayedEventTemplates={
    academicSuccess:E(0,120,"Your earlier academic dedication has been recognized by a teacher.",[
        C("Request a recommendation",{intelligence:2,reputation:3}),
        C("Thank your teacher",{happiness:3})
    ]),
    academicStruggle:E(0,120,"Earlier academic difficulties are affecting your coursework.",[
        C("Seek tutoring",{intelligence:4,happiness:-1}),
        C("Study independently",{intelligence:2})
    ]),
    childhoodFriend:E(0,120,"A childhood friend reconnects with you.",[
        C("Reconnect",{happiness:6}),
        C("Exchange occasional messages",{happiness:3})
    ]),
    scienceOpportunity:E(0,120,"A teacher recommends you for an advanced science opportunity.",[
        C("Apply",{intelligence:2},{success:S(35,"intelligence",0.3,{intelligence:5,happiness:4},{happiness:-2},"You are accepted.","You are not selected.")}),
        C("Decline",{happiness:1})
    ]),
    sportsOpportunity:E(0,120,"Your former coach recommends you for a competitive sports program.",[
        C("Try out",{health:2},{success:S(35,"health",0.3,{happiness:5,health:3},{happiness:-2},"You make the team.","You are not selected.")}),
        C("Decline",{happiness:1})
    ]),
    collegeScholarship:E(0,120,"Your academic record qualifies you to apply for a scholarship.",[
        C("Submit an application",{intelligence:1},{success:S(25,"intelligence",0.3,{money:2500,happiness:5},{happiness:-2},"You receive a scholarship.","Your application is unsuccessful.")}),
        C("Pursue other opportunities",{happiness:2})
    ]),
    volunteerReference:E(0,120,"Your former volunteer supervisor offers a professional reference.",[
        C("Accept the reference",{reputation:5,happiness:3}),
        C("Thank them",{happiness:2})
    ]),
    academicNetwork:E(0,120,"A former academic contact informs you about an opportunity.",[
        C("Apply",{intelligence:2},{success:S(40,"intelligence",0.2,{reputation:4,happiness:4},{happiness:-1},"Your application succeeds.","You are not selected.")}),
        C("Decline",{happiness:1})
    ]),
    careerConnection:E(0,120,"A former professional contact reaches out about an opportunity.",[
        C("Pursue the opportunity",{intelligence:1},{success:S(35,"reputation",0.3,{money:3000,reputation:3},{happiness:-2},"You receive a paid project.","The opportunity does not materialize.")}),
        C("Remain in your current position",{happiness:2})
    ]),
    careerOpportunity:E(0,120,"A professional connection contacts you about a potential job.",[
        C("Attend an interview",{intelligence:1},{success:S(35,"reputation",0.25,{money:2500,happiness:4},{happiness:-2},"You receive an offer with a signing bonus.","The interview does not lead to an offer.")}),
        C("Decline",{happiness:2})
    ]),
    financialDifficulty:E(0,120,"Earlier spending decisions have created financial pressure.",[
        C("Create a repayment plan",{money:-500,financialDiscipline:5}),
        C("Reduce expenses",{happiness:-3,financialDiscipline:3})
    ]),
    businessGrowth:E(0,120,"Your former business venture presents another opportunity.",[
        C("Expand operations ($2000)",{money:-2000},{success:S(35,"intelligence",0.25,{money:5000,happiness:4},{money:-500,happiness:-3},"The expansion succeeds.","The expansion performs poorly.")}),
        C("Maintain your current position",{happiness:2})
    ]),
    leadershipSuccess:E(0,120,"Your previous leadership experience is recognized.",[
        C("Request a bonus",{},{success:S(35,"reputation",0.3,{money:3000,happiness:3},{happiness:-1},"Your bonus is approved.","Your request is declined.")}),
        C("Request professional development",{intelligence:4,reputation:2})
    ]),
    propertyInvestment:E(0,120,"The value of your renovated property has changed.",[
        C("Sell the property",{},{success:S(50,"financialDiscipline",0.15,{money:20000,happiness:3},{money:8000,happiness:-3},"The sale produces a strong return.","The sale produces a smaller return.")}),
        C("Continue living there",{happiness:5})
    ]),
    financialSecurity:E(0,120,"An unexpected expense arises, but your emergency planning helps.",[
        C("Use available funds",{money:-500,happiness:2}),
        C("Reduce discretionary spending",{happiness:-2,financialDiscipline:3})
    ]),
    careerEducation:E(0,120,"Your continuing education creates a professional opportunity.",[
        C("Apply for advancement",{intelligence:1},{success:S(35,"intelligence",0.25,{money:3000,reputation:3},{happiness:-2},"Your application succeeds.","You are not selected.")}),
        C("Continue in your current role",{happiness:2})
    ]),
    retirementSecurity:E(0,120,"Your long-term planning has improved your retirement security.",[
        C("Enjoy additional spending",{money:1000,happiness:5}),
        C("Preserve your savings",{financialDiscipline:4,happiness:2})
    ]),
    healthyAging:E(0,120,"Your earlier healthy habits are helping you maintain your well-being.",[
        C("Continue your routine",{health:5,happiness:3}),
        C("Try a new activity",{health:3,happiness:4})
    ]),
    communityRecognition:E(0,120,"Your community involvement is recognized at a local event.",[
        C("Attend the ceremony",{happiness:6,reputation:4}),
        C("Celebrate privately",{happiness:4})
    ])
};
function applyEventEffects(effects={}) {
    for(const [key,value] of Object.entries(effects)) {
        if(key==="money") {
            player.money+=value;
        } else if(["health","happiness","intelligence","reputation","financialDiscipline"].includes(key)) {
            player[key]=clamp((player[key] ?? 50)+value);
        }
    }
}
function calculateEventChance(config) {
    const stat=player[config.stat] ?? 50;
    const base=config.chance ?? 50;
    const modifier=config.modifier ?? 0;
    const experienceBonus=config.experience ? Math.min(10,player.workExperience*config.experience) : 0;
    return Math.max(5,Math.min(90,base+(stat-50)*modifier+experienceBonus));
}
function resolveEventOutcome(config) {
    const chance=calculateEventChance(config);
    const success=Math.random()*100<chance;
    applyEventEffects(success ? config.effects || {} : config.failure || {});
    return {
        success,
        text:success ? config.successText || "Your decision succeeds." : config.failureText || "Things do not go as planned."
    };
}
function scheduleDelayedEvent(delay) {
    if(!delay || !delayedEventTemplates[delay.type]) return;
    if(Math.random()*100 >= (delay.chance ?? 100)) return;
    player.delayedEvents.push({
        triggerAge:player.age+Math.max(1,delay.years),
        type:delay.type
    });
}
function canAffordChoice(choice) {
    const initial=choice.effects?.money ?? 0;
    if(player.money+initial<0) return false;
    if(choice.success) {
        const successful=choice.success.effects?.money ?? 0;
        const unsuccessful=choice.success.failure?.money ?? 0;
        if(player.money+initial+Math.min(successful,unsuccessful)<0) return false;
    }
    return true;
}
function finishEvent(text) {
    pendingEvent=false;
    player.eventState=null;
    $("eventDescription").textContent=text;
    $("eventChoices").innerHTML="";
    updateStats();
    saveProgress();
}
function renderEventChoices(event,stage=1) {
    pendingEvent=true;
    $("eventDescription").textContent=event.text;
    $("eventChoices").innerHTML="";
    event.choices.forEach(choice => {
        const button=document.createElement("button");
        button.type="button";
        button.textContent=choice.text;
        button.addEventListener("click",() => {
            if(!player || !player.alive || !pendingEvent) return;
            if(!canAffordChoice(choice)) {
                alert("You do not have enough money for this decision.");
                return;
            }
            applyEventEffects(choice.effects);
            let outcomeText="";
            let succeeded=true;
            if(choice.success) {
                const result=resolveEventOutcome(choice.success);
                outcomeText=result.text;
                succeeded=result.success;
            }
            if(choice.delay && (!choice.success || succeeded)) scheduleDelayedEvent(choice.delay);
            player.eventHistory.push({
                age:player.age,
                choice:choice.text,
                result:outcomeText || "Completed"
            });
            if(player.eventHistory.length>100) player.eventHistory.shift();
            if(choice.next && choice.followups && stage===1) {
                const nextEvent={text:choice.next,choices:choice.followups};
                player.eventState={type:"chain",stage:2,event:nextEvent};
                renderEventChoices(nextEvent,2);
                updateStats();
                saveProgress();
            } else {
                const message=outcomeText ? `${outcomeText} You chose: ${choice.text}` : `You chose: ${choice.text}`;
                finishEvent(message);
            }
        });
        $("eventChoices").appendChild(button);
    });
}
function restoreEvent() {
    pendingEvent=false;
    const state=player.eventState;
    if(state?.type==="chain" && state.event) {
        renderEventChoices(state.event,state.stage);
        return;
    }
    if(state?.type==="normal") {
        const event=lifeEvents[state.index];
        if(event) {
            renderEventChoices(event,1);
            return;
        }
    }
    if(state?.type==="delayed") {
        const event=delayedEventTemplates[state.eventType];
        if(event) {
            renderEventChoices(event,2);
            return;
        }
    }
    if(state?.index>=0) {
        const event=lifeEvents[state.index];
        if(event) {
            renderEventChoices(event,1);
            return;
        }
    }
    player.eventState=null;
    $("eventDescription").textContent=player.age<6 ? `You are now ${player.age} years old!` : "Choose Age Up to continue your life.";
    $("eventChoices").innerHTML="";
}
function generateLifeEvent() {
    player.delayedEvents ||= [];
    player.recentEventIndices ||= [];
    player.eventCounts ||= {};
    player.delayedEventCounts ||= {};
    player.activityHistory ||= {};
    player.businessStarted ??= false;
    const dueIndex=player.delayedEvents.findIndex(event => event.triggerAge<=player.age);
    if(dueIndex!==-1) {
        const delayed=player.delayedEvents.splice(dueIndex,1)[0];
        const event=delayedEventTemplates[delayed.type];
        if(event) {
            player.eventState={type:"delayed",eventType:delayed.type};
            renderEventChoices(event,2);
            saveProgress();
            return;
        }
    }
    const eligible=lifeEvents.map((event,index)=>({event,index})).filter(item => player.age>=item.event.minAge && player.age<=item.event.maxAge);
    if(!eligible.length) {
        finishEvent(`You are now ${player.age} years old.`);
        return;
    }
    let available=eligible.filter(item => !player.recentEventIndices.includes(item.index));
    if(!available.length) {
        player.recentEventIndices=[];
        available=eligible;
    }
    const chosen=available[random(0,available.length-1)];
    player.recentEventIndices.push(chosen.index);
    if(player.recentEventIndices.length>3) player.recentEventIndices.shift();
    player.eventState={type:"normal",index:chosen.index};
    renderEventChoices(chosen.event,1);
    saveProgress();
}
const majors=["General Studies","Business","Computer Science","Engineering","Biology","Nursing","Accounting","Education","Psychology"];
const educationPrograms=[
    {name:"Associate Degree",duration:2,cost:6000,minAge:18,requirement:"High School Graduate",intelligence:10},
    {name:"Bachelor's Degree",duration:4,cost:12000,minAge:18,requirement:"High School Graduate",intelligence:15},
    {name:"Master's Degree",duration:2,cost:15000,minAge:20,requirement:"Bachelor's Degree",intelligence:10},
    {name:"Medical Degree",duration:4,cost:30000,minAge:22,requirement:"Bachelor's Degree",intelligence:15},
    {name:"Doctoral Degree",duration:5,cost:20000,minAge:22,requirement:"Bachelor's Degree",intelligence:15}
];
function hasDegree(degree) {
    return degree==="None" || (degree==="High School Graduate" && player.age>=18) || player.completedDegrees.includes(degree);
}
function startProgram(program,major) {
    if(player.educationProgram) {
        alert("Finish your current program first.");
        return;
    }
    if(player.age<program.minAge || !hasDegree(program.requirement)) {
        alert(`Requires ${program.requirement} and minimum age ${program.minAge}.`);
        return;
    }
    if(hasDegree(program.name)) {
        alert("You already hold this degree.");
        return;
    }
    if(program.name==="Medical Degree" && player.degreeMajors["Bachelor's Degree"]!=="Biology") {
        alert("For this game, medical school requires a Biology bachelor's degree.");
        return;
    }
    player.educationProgram=program.name;
    player.educationMajor=major;
    player.educationProgress=0;
    player.educationDuration=program.duration;
    player.educationCost=program.cost;
    player.scholarship=0;
    alert(`Enrolled in ${program.name}${major ? " in "+major : ""}. Tuition is ${formatMoney(program.cost)} per year.`);
    saveProgress();
    closeMenu();
}
function progressEducation() {
    if(!player.educationProgram) return;
    const cost=Math.max(0,player.educationCost-player.scholarship);
    if(player.money<cost) {
        player.studentLoans+=cost-player.money;
        player.money=0;
    } else {
        player.money-=cost;
    }
    player.educationProgress++;
    if(player.educationProgress>=player.educationDuration) {
        const program=educationPrograms.find(item => item.name===player.educationProgram);
        if(!program) {
            player.educationProgram=null;
            return;
        }
        player.completedDegrees.push(program.name);
        player.degreeMajors[program.name]=player.educationMajor;
        player.education=program.name;
        player.intelligence=clamp(player.intelligence+program.intelligence);
        alert(`Graduated: ${program.name}${player.educationMajor ? " in "+player.educationMajor : ""}!`);
        player.educationProgram=null;
        player.educationMajor=null;
        player.educationProgress=0;
        player.educationDuration=0;
        player.educationCost=0;
        player.scholarship=0;
    }
}
function obtainCertification(name,cost,eligible) {
    if(player.certifications.includes(name)) {
        alert("Already licensed.");
        return;
    }
    if(!eligible()) {
        alert("You have not met the education or training requirements.");
        return;
    }
    if(player.money<cost) {
        alert("Not enough money.");
        return;
    }
    player.money-=cost;
    player.certifications.push(name);
    alert(`You earned your ${name}!`);
    updateStats();
    saveProgress();
    closeMenu();
}
function requirementsMenu() {
    if (!player || !player.alive) return;
    const options = [];
    options.push({
        text: "===== EDUCATION REQUIREMENTS =====",
        action: () => {}
    });
    educationPrograms.forEach(program => {
        const requirements = [
            {label: `Age ${program.minAge}+`, met: player.age >= program.minAge},
            {label: program.requirement, met: hasDegree(program.requirement)},
            {label: "Not already completed", met: !hasDegree(program.name)},
            {label: "Not currently enrolled", met: !player.educationProgram}
        ];
        if (program.name === "Medical Degree") {
            requirements.push({
                label: "Biology Bachelor's Degree",
                met: player.degreeMajors["Bachelor's Degree"] === "Biology"
            });
        }
        const eligible = requirements.every(req => req.met);
        options.push({
            text: `${eligible ? "✅" : "🔒"} ${program.name}`,
            action: () => {
                alert(
                    `${program.name}\n\n` +
                    requirements.map(req => `${req.met ? "✅" : "❌"} ${req.label}`).join("\n") +
                    `\n\nDuration: ${program.duration} years` +
                    `\nTuition: ${formatMoney(program.cost)}/year`
                );
            }
        });
    });
    options.push({
        text: "===== CAREER REQUIREMENTS =====",
        action: () => {}
    });
    jobs.forEach(job => {
        const requirements = [
            {label: `Age ${job.minAge}+`, met: player.age >= job.minAge},
            {label: `Intelligence ${job.intelligence}+`, met: player.intelligence >= job.intelligence},
            {label: job.education, met: hasDegree(job.education)},
            {label: `${job.experience} years of experience`, met: player.workExperience >= job.experience}
        ];
        if (job.major) {
            requirements.push({
                label: `${job.major} major`,
                met: player.degreeMajors[job.education] === job.major
            });
        }
        if (job.priorJob) {
            requirements.push({
                label: `Previous job: ${job.priorJob}`,
                met: player.careerHistory.some(entry => entry.job === job.priorJob)
            });
        }
        if (job.certification) {
            requirements.push({
                label: job.certification,
                met: player.certifications.includes(job.certification)
            });
        }
        if (job.residency) {
            requirements.push({
                label: `${job.residency} years of residency`,
                met: player.medicalResidency >= job.residency
            });
        }
        const eligible = requirements.every(req => req.met);
        options.push({
            text: `${eligible ? "✅" : "🔒"} ${job.name}`,
            action: () => {
                alert(
                    `${job.name}\n\n` +
                    requirements.map(req => `${req.met ? "✅" : "❌"} ${req.label}`).join("\n") +
                    `\n\nAnnual Salary: ${formatMoney(job.salary)}`
                );
            }
        });
    });
    options.push({
        text: "===== FINANCIAL REQUIREMENTS =====",
        action: () => {}
    });
    const financialActions = [
        {
            name: "Deposit $1,000 Into Savings",
            requirements: [{label: "$1,000 cash", met: player.money >= 1000}]
        },
        {
            name: "Withdraw $1,000 From Savings",
            requirements: [{label: "$1,000 savings", met: player.savings >= 1000}]
        },
        {
            name: "Invest $500",
            requirements: [
                {label: "$500 cash", met: player.money >= 500},
                {label: "Fewer than 2 investments this year", met: player.investmentsThisYear < 2}
            ]
        }
    ];
    financialActions.forEach(action => {
        const eligible = action.requirements.every(req => req.met);
        options.push({
            text: `${eligible ? "✅" : "🔒"} ${action.name}`,
            action: () => {
                alert(
                    `${action.name}\n\n` +
                    action.requirements.map(req => `${req.met ? "✅" : "❌"} ${req.label}`).join("\n")
                );
            }
        });
    });
    options.push({
        text: "===== RELATIONSHIP REQUIREMENTS =====",
        action: () => {}
    });
    const relationshipActions = [
        {
            name: "Make Friends",
            requirements: [
                {label: "Fewer than 3 relationship actions this year", met: player.relationshipActionsThisYear < 3}
            ]
        },
        {
            name: "Spend Time With Family",
            requirements: [
                {label: "Under age 13", met: player.age < 13},
                {label: "Fewer than 3 relationship actions this year", met: player.relationshipActionsThisYear < 3}
            ]
        },
        {
            name: "Go on a Date",
            requirements: [
                {label: "Age 13+", met: player.age >= 13},
                {label: "$100 cash", met: player.money >= 100},
                {label: "Fewer than 3 relationship actions this year", met: player.relationshipActionsThisYear < 3}
            ]
        }
    ];
    relationshipActions.forEach(action => {
        const eligible = action.requirements.every(req => req.met);
        options.push({
            text: `${eligible ? "✅" : "🔒"} ${action.name}`,
            action: () => {
                alert(
                    `${action.name}\n\n` +
                    action.requirements.map(req => `${req.met ? "✅" : "❌"} ${req.label}`).join("\n")
                );
            }
        });
    });
    options.push({
        text: "===== ACTIVITY REQUIREMENTS =====",
        action: () => {}
    });
    const activities = [
        {name: "Exercise", cost: 0},
        {name: "Read a Book", cost: 0},
        {name: "Play Video Games", cost: 0},
        {name: "Go Shopping", cost: 200},
        {name: "Go on Vacation", cost: 2000},
        {name: "Volunteer", cost: 0}
    ];
    activities.forEach(activity => {
        const requirements = [
            {label: `${formatMoney(activity.cost)} available`, met: player.money >= activity.cost},
            {label: "Fewer than 3 activities this year", met: player.activitiesThisYear < 3}
        ];
        const eligible = requirements.every(req => req.met);
        options.push({
            text: `${eligible ? "✅" : "🔒"} ${activity.name}`,
            action: () => {
                alert(
                    `${activity.name}\n\n` +
                    requirements.map(req => `${req.met ? "✅" : "❌"} ${req.label}`).join("\n")
                );
            }
        });
    });
    openMenu("Requirements", options);
}
function educationMenu() {
    const options=[];
    if(player.age<18) {
        options.push({
            text:"Study (+5 Intelligence)",
            action:() => {
                if(player.lastEducationStudyAge===player.age) {
                    alert("You already completed extra studying this year.");
                    return;
                }
                player.lastEducationStudyAge=player.age;
                player.intelligence=clamp(player.intelligence+5);
                player.happiness=clamp(player.happiness-2);
                updateStats();
                saveProgress();
                closeMenu();
            }
        });
    } else if(player.educationProgram) {
        options.push({
            text:`View ${player.educationProgram} (${player.educationProgress}/${player.educationDuration} years)`,
            action:() => alert(`Major: ${player.educationMajor || "N/A"}\nTuition: ${formatMoney(player.educationCost)}/year\nScholarship: ${formatMoney(player.scholarship)}/year\nLoans: ${formatMoney(player.studentLoans)}`)
        });
        options.push({
            text:"Apply for annual scholarship",
            action:() => {
                if(player.scholarship>0) {
                    alert("You already have a scholarship for this program.");
                    return;
                }
                if(player.lastScholarshipApplicationAge===player.age) {
                    alert("You already applied for a scholarship this year.");
                    return;
                }
                player.lastScholarshipApplicationAge=player.age;
                const chance=Math.max(10,Math.min(75,25+(player.intelligence-50)*0.6));
                if(Math.random()*100<chance) {
                    const award=player.intelligence>=75 ? random(2000,8000) : random(1000,4000);
                    player.scholarship=Math.min(player.educationCost,award);
                    alert(`Scholarship awarded: ${formatMoney(player.scholarship)} per year.`);
                } else {
                    alert("Your scholarship application was unsuccessful. You may try again next year.");
                }
                saveProgress();
                closeMenu();
            }
        });
        options.push({
            text:"Withdraw from program",
            action:() => {
                if(!confirm("Leave your current program? Completed years will be lost.")) return;
                player.educationProgram=null;
                player.educationMajor=null;
                player.educationProgress=0;
                player.educationDuration=0;
                player.educationCost=0;
                player.scholarship=0;
                saveProgress();
                closeMenu();
            }
        });
    } else {
        for(const program of educationPrograms) {
            let availableMajors;
            if(program.name==="Medical Degree") availableMajors=["Medicine"];
            else if(program.name==="Doctoral Degree") availableMajors=["Biology","Engineering","Psychology"];
            else if(program.name==="Master's Degree") availableMajors=["Business","Computer Science","Engineering","Education","Psychology"];
            else availableMajors=majors;
            for(const major of availableMajors) {
                options.push({
                    text:`${program.name} - ${major} (${program.duration} years, ${formatMoney(program.cost)}/year)`,
                    action:()=>startProgram(program,major)
                });
            }
        }
    }
    if(player.age>=18) {
        options.push({
            text:`View student loans: ${formatMoney(player.studentLoans)}`,
            action:()=>alert(`Outstanding student loans: ${formatMoney(player.studentLoans)}. Interest accrues at 4% annually.`)
        });
        options.push({
            text:"Repay $1,000 in student loans",
            action:() => {
                const amount=Math.min(1000,player.studentLoans);
                if(!amount) {
                    alert("No outstanding loans.");
                    return;
                }
                if(player.money<amount) {
                    alert("Not enough cash.");
                    return;
                }
                player.money-=amount;
                player.studentLoans-=amount;
                updateStats();
                saveProgress();
                closeMenu();
            }
        });
        options.push({
            text:"Take RN licensing exam ($500)",
            action:()=>obtainCertification("RN License",500,()=>(
                hasDegree("Associate Degree") && player.degreeMajors["Associate Degree"]==="Nursing"
            ) || (
                hasDegree("Bachelor's Degree") && player.degreeMajors["Bachelor's Degree"]==="Nursing"
            ))
        });
        options.push({
            text:"Complete medical licensing exam ($1000)",
            action:()=>obtainCertification("Medical License",1000,()=>hasDegree("Medical Degree") && player.medicalResidency>=3)
        });
    }
    openMenu("Education",options);
}
const jobs=[
    {name:"Fast Food Worker",salary:22000,minAge:16,intelligence:0,education:"None",experience:0},
    {name:"Cashier",salary:28000,minAge:16,intelligence:0,education:"None",experience:0},
    {name:"Retail Supervisor",salary:42000,minAge:18,intelligence:35,education:"None",experience:2},
    {name:"Office Administrator",salary:45000,minAge:18,intelligence:40,education:"High School Graduate",experience:0},
    {name:"Electrician Apprentice",salary:35000,minAge:18,intelligence:40,education:"High School Graduate",experience:0},
    {name:"Electrician",salary:65000,minAge:22,intelligence:50,education:"High School Graduate",experience:4,priorJob:"Electrician Apprentice"},
    {name:"Registered Nurse",salary:80000,minAge:20,intelligence:65,education:"Associate Degree",major:"Nursing",experience:0,certification:"RN License"},
    {name:"Accountant",salary:70000,minAge:22,intelligence:65,education:"Bachelor's Degree",major:"Accounting",experience:0},
    {name:"Software Developer",salary:95000,minAge:22,intelligence:70,education:"Bachelor's Degree",major:"Computer Science",experience:0},
    {name:"Mechanical Engineer",salary:90000,minAge:22,intelligence:75,education:"Bachelor's Degree",major:"Engineering",experience:0},
    {name:"Engineering Manager",salary:145000,minAge:28,intelligence:80,education:"Bachelor's Degree",major:"Engineering",experience:6,priorJob:"Mechanical Engineer"},
    {name:"Medical Resident",salary:70000,minAge:26,intelligence:85,education:"Medical Degree",experience:0},
    {name:"Physician",salary:220000,minAge:29,intelligence:90,education:"Medical Degree",experience:3,certification:"Medical License",residency:3},
    {name:"Research Scientist",salary:110000,minAge:27,intelligence:85,education:"Doctoral Degree",experience:0},
    {name:"Chief Executive Officer",salary:250000,minAge:35,intelligence:90,education:"Bachelor's Degree",major:"Business",experience:12,priorJob:"Retail Supervisor"}
];
function careerMenu() {
    if(player.age<16) {
        alert("You must be at least 16 to work.");
        return;
    }
    const options=jobs.map(job=>({
        text:`${job.name} (${formatMoney(job.salary)}/year)`,
        action:() => {
            if(player.age<job.minAge) {
                alert(`Minimum age: ${job.minAge}.`);
                return;
            }
            if(player.intelligence<job.intelligence) {
                alert(`Need ${job.intelligence} intelligence.`);
                return;
            }
            if(!hasDegree(job.education)) {
                alert(`Requires ${job.education}.`);
                return;
            }
            if(job.major && player.degreeMajors[job.education]!==job.major) {
                alert(`Requires a ${job.major} major.`);
                return;
            }
            if(player.workExperience<job.experience) {
                alert(`Requires ${job.experience} years of work experience.`);
                return;
            }
            if(job.priorJob && !player.careerHistory.some(entry=>entry.job===job.priorJob)) {
                alert(`Requires previous experience as ${job.priorJob}.`);
                return;
            }
            if(job.certification && !player.certifications.includes(job.certification)) {
                alert(`Requires ${job.certification}.`);
                return;
            }
            if(job.residency && player.medicalResidency<job.residency) {
                alert(`Requires ${job.residency} years of residency.`);
                return;
            }
            if(player.career===job.name) {
                alert("You already hold this job.");
                return;
            }
            player.career=job.name;
            player.salary=job.salary;
            player.yearsAtJob=0;
            player.careerLevel=1;
            player.careerHistory.push({job:job.name,startedAt:player.age});
            alert(`Hired as ${job.name}!`);
            updateStats();
            saveProgress();
            closeMenu();
        }
    }));
    options.push({
        text:"Request Promotion",
        action:() => {
            if(player.career==="Unemployed") {
                alert("You are unemployed.");
                return;
            }
            if(player.yearsAtJob<2) {
                alert("Work at this job for at least 2 years.");
                return;
            }
            if(player.lastPromotionAge===player.age) {
                alert("You already requested a promotion this year.");
                return;
            }
            player.lastPromotionAge=player.age;
            const chance=Math.min(80,25+player.intelligence/4+player.yearsAtJob*3+player.reputation/10);
            if(random(1,100)<=chance) {
                const raise=Math.round(player.salary*0.08);
                player.salary+=raise;
                player.careerLevel++;
                player.reputation=clamp(player.reputation+3);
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
        text:"Quit Job",
        action:() => {
            if(player.career==="Unemployed") {
                alert("You are already unemployed.");
                return;
            }
            player.career="Unemployed";
            player.salary=0;
            player.yearsAtJob=0;
            player.careerLevel=0;
            updateStats();
            saveProgress();
            closeMenu();
        }
    });
    openMenu("Careers",options);
}
function ageUp() {
    if(!player || !player.alive) return;
    if(pendingEvent) {
        alert("Finish the current life event first.");
        return;
    }
    closeMenu();
    player.age++;
    player.activitiesThisYear=0;
    player.relationshipActionsThisYear=0;
    player.investmentsThisYear=0;
    if(player.age>=6 && player.age<=10) {
        player.education="Elementary School";
        player.intelligence=clamp(player.intelligence+random(1,3));
    } else if(player.age>=11 && player.age<=13) {
        player.education="Middle School";
        player.intelligence=clamp(player.intelligence+random(1,3));
    } else if(player.age>=14 && player.age<=17) {
        player.education="High School";
        player.intelligence=clamp(player.intelligence+random(1,4));
    } else if(player.age===18 && player.completedDegrees.length===0) {
        player.education="High School Graduate";
    }
    if(player.age>=16 && player.career!=="Unemployed") {
        player.money+=player.salary;
        player.yearsWorked++;
        player.workExperience++;
        player.yearsAtJob++;
        if(player.career==="Medical Resident") player.medicalResidency++;
        if(Math.random()<0.4) player.salary=Math.round(player.salary*1.03);
    }
    progressEducation();
    if(player.studentLoans>0) player.studentLoans=Math.round(player.studentLoans*1.04);
    if(player.age>=65) {
        player.health=clamp(player.health-random(2,6));
    } else if(player.age>=40) {
        player.health=clamp(player.health-random(0,3));
    }
    player.happiness=clamp(player.happiness+random(-5,3));
    if(player.money<0) player.happiness=clamp(player.happiness-5);
    if(player.health<=0 || player.age>=120) {
        endLife();
        return;
    }
    if(player.age>=75) {
        const deathChance=Math.min(0.8,(player.age-74)*0.015);
        if(Math.random()<deathChance) {
            endLife();
            return;
        }
    }
    updateStats();
    generateLifeEvent();
    saveProgress();
}
const actionMenuButtonIds={
    Requirements:"requirementsButton",
    Education:"educationButton",
    Careers:"careerButton",
    Finances:"financeButton",
    Relationships:"relationshipsButton",
    Activities:"activitiesButton"
};
function updateMenuAccessibility(activeId=null) {
    for(const id of Object.values(actionMenuButtonIds)) {
        const button=$(id);
        if(button) button.setAttribute("aria-expanded",String(id===activeId));
    }
}
function openMenu(title,options) {
    if(!player || !player.alive) return;
    const menu=$("actionMenu");
    const content=$("actionMenuContent");
    const selectedButton=$(actionMenuButtonIds[title]);
    if(!menu || !content || !selectedButton) {
        console.error("Unable to locate the selected action menu.");
        return;
    }
    $("actionMenuTitle").textContent=title;
    content.innerHTML="";
    options.forEach(option=>{
        const button=document.createElement("button");
        button.type="button";
        button.textContent=option.text;
        button.addEventListener("click",()=>{
            try {
                option.action();
            } catch(error) {
                console.error("Action menu error:",error);
                alert("An error occurred while performing this action.");
            }
        });
        content.appendChild(button);
    });
    selectedButton.insertAdjacentElement("afterend",menu);
    menu.style.position="static";
    menu.style.display="block";
    updateMenuAccessibility(selectedButton.id);
}
function closeMenu() {
    const menu=$("actionMenu");
    if(menu) menu.style.display="none";
    updateMenuAccessibility();
}
function financeMenu() {
    openMenu("Finances",[
        {
            text:"View Financial Information",
            action:()=>alert(`Cash: ${formatMoney(player.money)}\nSavings: ${formatMoney(player.savings)}\nAnnual Salary: ${formatMoney(player.salary)}\nStudent Loans: ${formatMoney(player.studentLoans)}`)
        },
        {
            text:"Deposit $1,000 Into Savings",
            action:() => {
                if(player.money<1000) {
                    alert("Not enough money.");
                    return;
                }
                player.money-=1000;
                player.savings+=1000;
                player.financialDiscipline=clamp(player.financialDiscipline+1);
                updateStats();
                saveProgress();
                closeMenu();
            }
        },
        {
            text:"Withdraw $1,000 From Savings",
            action:() => {
                if(player.savings<1000) {
                    alert("Not enough savings.");
                    return;
                }
                player.savings-=1000;
                player.money+=1000;
                updateStats();
                saveProgress();
                closeMenu();
            }
        },
        {
            text:"Invest $500",
            action:() => {
                if(player.investmentsThisYear>=2) {
                    alert("You have reached your investment limit for this year.");
                    return;
                }
                if(player.money<500) {
                    alert("Not enough money.");
                    return;
                }
                const result=random(-250,250);
                player.money+=result;
                player.investmentsThisYear++;
                alert(result>=0 ? `Your investment earned ${formatMoney(result)}!` : `Your investment lost ${formatMoney(-result)}.`);
                updateStats();
                saveProgress();
                closeMenu();
            }
        }
    ]);
}
function useRelationshipAction(action) {
    if(player.relationshipActionsThisYear>=3) {
        alert("You have reached your relationship activity limit for this year.");
        closeMenu();
        return;
    }
    if(action()===false) return;
    player.relationshipActionsThisYear++;
    updateStats();
    saveProgress();
    closeMenu();
}
function relationshipsMenu() {
    const options=[
        {
            text:"Make Friends",
            action:()=>useRelationshipAction(()=>{
                player.happiness=clamp(player.happiness+(player.age<13 ? 5 : 8));
            })
        }
    ];
    if(player.age<13) {
        options.unshift({
            text:"Spend Time With Family",
            action:()=>useRelationshipAction(()=>{
                player.happiness=clamp(player.happiness+8);
            })
        });
    } else {
        options.push({
            text:"Go on a Date ($100)",
            action:()=>useRelationshipAction(()=>{
                if(player.money<100) {
                    alert("Not enough money.");
                    return false;
                }
                player.money-=100;
                player.relationshipPoints+=15;
                player.happiness=clamp(player.happiness+10);
                if(player.relationshipPoints>=50) player.relationship="In a Relationship";
            })
        });
        options.push({
            text:"View Relationship Status",
            action:()=>alert(`Status: ${player.relationship}\nRelationship Points: ${player.relationshipPoints}`)
        });
    }
    openMenu("Relationships",options);
}
function activitiesMenu() {
    if(player.activitiesThisYear>=3) {
        alert("You have reached your activity limit for this year.");
        return;
    }
    const activities=[
        {text:"Exercise",health:10,happiness:3,money:0},
        {text:"Read a Book",intelligence:6,happiness:2,money:0},
        {text:"Play Video Games",happiness:10,health:-2,money:0},
        {text:"Go Shopping ($200)",happiness:12,money:-200},
        {text:"Go on Vacation ($2000)",happiness:25,health:5,money:-2000},
        {text:"Volunteer",happiness:8,intelligence:3,money:0}
    ];
    openMenu("Activities",activities.map(activity=>({
        text:activity.text,
        action:() => {
            if(player.activitiesThisYear>=3) {
                alert("You have reached your activity limit for this year.");
                closeMenu();
                return;
            }
            if(player.money+activity.money<0) {
                alert("Not enough money.");
                return;
            }
            player.money+=activity.money;
            for(const stat of ["health","happiness","intelligence"]) {
                if(activity[stat]) player[stat]=clamp(player[stat]+activity[stat]);
            }
            if(activity.text==="Volunteer") player.reputation=clamp(player.reputation+2);
            player.activitiesThisYear++;
            updateStats();
            saveProgress();
            closeMenu();
        }
    })));
}
function calculateScore() {
    if(!player) return 0;
    const wealth=Math.max(0,player.money+player.savings-player.studentLoans);
    return Math.round(player.age*10+player.happiness*5+player.intelligence*5+wealth/100+player.yearsWorked*20+player.reputation*2);
}
function endLife() {
    console.log("endLife() started");
    if (!player) {
        alert("No player found.");
        return;
    }
    player.alive = false;
    pendingEvent = false;
    player.eventState = null;
    const values = {
        finalAge: player.age ?? 0,
        finalMoney: ((player.money ?? 0) + (player.savings ?? 0) - (player.studentLoans ?? 0)).toLocaleString(),
        finalCareer: player.career ?? "Unemployed",
        finalHappiness: player.happiness ?? 0,
        finalEducation: player.education ?? "None",
        finalScore: calculateScore().toLocaleString()
    };
    for (const [id, value] of Object.entries(values)) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }
    const actionMenu = document.getElementById("actionMenu");
    if (actionMenu) {
        actionMenu.style.display = "none";
    }
    updateMenuAccessibility();
    showScreen("scoreScreen");
    saveProgress();
    console.log("End Life completed successfully");
}
function manuallyEndLife() {
    console.log("End Life button activated");
    if (!player) {
        alert("No active character exists.");
        return;
    }
    const confirmed = confirm("Are you sure you want to end this life?");
    if (confirmed) {
        endLife();
    }
}
function exitGame() {
    saveProgress();
    currentUser=null;
    player=null;
    pendingEvent=false;
    closeMenu();
    showScreen("loginScreen");
}
function newLife() {
    if(!currentUser) {
        showScreen("loginScreen");
        return;
    }
    const accounts=getAccounts();
    if(!accounts[currentUser]) {
        currentUser=null;
        player=null;
        showScreen("loginScreen");
        return;
    }
    player=null;
    pendingEvent=false;
    accounts[currentUser].game=null;
    saveAccounts(accounts);
    $("characterName").value="";
    for(const id of ["genderDropdown","countryDropdown","difficultyDropdown"]) {
        $(id).value="Select";
    }
    closeMenu();
    showScreen("gameScreen");
}
function bindButton(id,handler) {
    const button=$(id);
    if(!button) {
        console.error(`Missing button: ${id}`);
        return;
    }
    button.addEventListener("click",event=>{
        event.preventDefault();
        try {
            const result=handler(event);
            if(result && typeof result.catch==="function") {
                result.catch(error=>{
                    console.error(`Error in ${id}:`,error);
                    alert("An unexpected error occurred.");
                });
            }
        } catch(error) {
            console.error(`Error in ${id}:`,error);
            alert("An unexpected error occurred.");
        }
    });
}
bindButton("loginButton",login);
bindButton("manageAccountsButton",()=>showScreen("accountManagementScreen"));
bindButton("deleteAccountButton",deleteAccount);
bindButton("clearAccountsButton",clearAccounts);
bindButton("backToLoginFromAccountMgmt",()=>showScreen("loginScreen"));
bindButton("themeColorButton",()=>{$("themeColorMenu").style.display="block";});
bindButton("closeThemeButton",()=>{$("themeColorMenu").style.display="none";});
bindButton("resetThemeButton",resetTheme);
["topColorPicker","midColorPicker","bottomColorPicker"].forEach(id=>{
    const element=$(id);
    if(element) element.addEventListener("input",updateTheme);
});
bindButton("startLifeButton",startLife);
bindButton("backButton",()=>showScreen("loginScreen"));
bindButton("ageUpButton",ageUp);
const endLifeButton = document.getElementById("endLifeButton");
if (endLifeButton) {
    endLifeButton.onclick = function(event) {
        event.preventDefault();
        console.log("End Life clicked");
        manuallyEndLife();
    };
}
bindButton("requirementsButton",requirementsMenu);
bindButton("educationButton",educationMenu);
bindButton("careerButton",careerMenu);
bindButton("financeButton",financeMenu);
bindButton("relationshipsButton",relationshipsMenu);
bindButton("activitiesButton",activitiesMenu);
bindButton("closeActionMenuButton",closeMenu);
bindButton("saveGameButton",saveGame);
bindButton("exitGameButton",exitGame);
bindButton("backButton2",newLife);
bindButton("returnToLoginButton",exitGame);
$("passwordInput").addEventListener("keydown",event=>{
    if(event.key==="Enter") login();
});
let savedTheme=null;
try {
    savedTheme=JSON.parse(localStorage.getItem("lifeSimTheme") || "null");
} catch {}
applyTheme(savedTheme || defaultTheme);
showScreen("loginScreen");
