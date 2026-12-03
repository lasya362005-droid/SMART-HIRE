
// SmartHire 2.0
// Local frontend demonstration

const $ = id => document.getElementById(id);

function load(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
        return [];
    }
}

let users = load("sh_users");
let applications = load("sh_applications");
let jobs = load("sh_jobs");
let notifications = load("sh_notifications");

let currentUser = null;
let roleChart = null;
let statusChart = null;

function saveData() {
    localStorage.setItem("sh_users", JSON.stringify(users));
    localStorage.setItem("sh_applications", JSON.stringify(applications));
    localStorage.setItem("sh_jobs", JSON.stringify(jobs));
    localStorage.setItem("sh_notifications", JSON.stringify(notifications));
}

function newId() {
    return crypto.randomUUID();
}

function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Job Role Keywords

const roleKeywords = {

    "Python Developer": [
        "python", "flask", "django", "fastapi",
        "sql", "rest api", "oop", "git",
        "pytest", "pandas", "numpy"
    ],

    "Frontend Developer": [
        "html", "css", "javascript", "react",
        "angular", "vue", "typescript", "bootstrap",
        "tailwind", "responsive design", "dom"
    ],

    "Java Developer": [
        "java", "jdbc", "spring boot", "hibernate",
        "oop", "maven", "junit", "mysql", "git"
    ],

    "AI/ML Engineer": [
        "machine learning", "deep learning",
        "artificial intelligence", "python",
        "tensorflow", "pytorch", "nlp",
        "computer vision", "scikit-learn",
        "transformers", "mlops"
    ],

    "Data Scientist": [
        "python", "statistics", "pandas",
        "numpy", "machine learning",
        "matplotlib", "seaborn", "scikit-learn",
        "data analysis", "feature engineering"
    ],

    "Data Analyst": [
        "sql", "excel", "power bi", "tableau",
        "data visualization", "python",
        "dashboard", "statistics", "reporting"
    ],

    "Backend Developer": [
        "node.js", "express", "java",
        "spring boot", "flask", "django",
        "mongodb", "sql", "rest api",
        "authentication", "microservices"
    ],

    "Full Stack Developer": [
        "html", "css", "javascript", "react",
        "node.js", "express", "mongodb",
        "sql", "rest api", "git"
    ],

    "Cloud Engineer": [
        "aws", "azure", "gcp", "docker",
        "kubernetes", "linux", "terraform",
        "cloud computing", "networking"
    ],

    "DevOps Engineer": [
        "docker", "kubernetes", "jenkins",
        "git", "linux", "ci/cd",
        "terraform", "ansible", "aws"
    ],

    "Software Tester": [
        "selenium", "testing", "pytest",
        "junit", "postman", "test cases",
        "automation testing", "manual testing"
    ],

    "Cybersecurity Analyst": [
        "cybersecurity", "network security",
        "linux", "wireshark", "firewall",
        "penetration testing", "cryptography"
    ]
};

const roles = Object.keys(roleKeywords);

// PDF Configuration

if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// Page Navigation

function showPage(pageId) {

    const pages = [
        "loginPage",
        "registerPage",
        "recruiterPage",
        "applicantPage"
    ];

    pages.forEach(id => {
        $(id).classList.add("hidden");
    });

    $(pageId).classList.remove("hidden");

    if (window.gsap) {
        gsap.fromTo(
            "#" + pageId,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.4 }
        );
    }

}

// Demo Password Hashing
// This does not replace secure server authentication.

async function hashPassword(password, salt) {

    const encoder = new TextEncoder();

    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const bits = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: encoder.encode(salt),
            iterations: 600000,
            hash: "SHA-256"
        },
        key,
        256
    );

    return Array.from(new Uint8Array(bits))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// Account Registration

async function register(event) {

    event.preventDefault();

    const name = $("registerName").value.trim();

    const email = $("registerEmail").value
        .trim().toLowerCase();

    const password = $("registerPassword").value;

    const confirm = $("confirmPassword").value;

    const role = $("registerRole").value;

    if (!name || password.length < 8) {
        $("registerMessage").textContent =
            "Enter a name and at least 8 password characters.";
        return;
    }

    if (password !== confirm) {
        $("registerMessage").textContent =
            "Passwords do not match.";
        return;
    }

    if (users.some(user => user.email === email)) {
        $("registerMessage").textContent =
            "An account already exists with this email.";
        return;
    }

    try {

        const salt = newId();

        users.push({
            id: newId(),
            name,
            email,
            role,
            salt,
            passwordHash: await hashPassword(password, salt)
        });

        saveData();

        event.target.reset();

        showPage("loginPage");

        $("loginMessage").textContent =
            "Account created successfully. Please login.";

    } catch (error) {

        $("registerMessage").textContent =
            "Registration failed. Run using localhost Live Server.";

    }

}

// Login

async function login(event) {

    event.preventDefault();

    const email = $("loginEmail").value
        .trim().toLowerCase();

    const password = $("loginPassword").value;

    const role = $("loginRole").value;

    const user = users.find(user =>
        user.email === email && user.role === role
    );

    try {

        if (!user ||
            user.passwordHash !==
            await hashPassword(password, user.salt)) {

            $("loginMessage").textContent =
                "Invalid email, password or account type.";

            return;
        }

        currentUser = user;

        $("currentUser").textContent = user.name;

        $("logoutBtn").classList.remove("hidden");

        $("loginMessage").textContent = "";

        event.target.reset();

        if (role === "recruiter") {

            showPage("recruiterPage");
            renderRecruiter();

        } else {

            showPage("applicantPage");
            renderApplicant();

        }

    } catch {

        $("loginMessage").textContent =
            "Login failed. Use Live Server on localhost.";

    }

}

// Logout

function logout() {

    currentUser = null;

    $("currentUser").textContent = "";

    $("logoutBtn").classList.add("hidden");

    $("candidateTable").innerHTML = "";
    $("myApplications").innerHTML = "";
    $("emailOutbox").innerHTML = "";
    $("myNotifications").innerHTML = "";

    if ($("decisionModal").open) {
        $("decisionModal").close();
    }

    showPage("loginPage");

}

// Resume Text Extraction

async function extractText(file) {

    if (!file) {
        throw new Error("Please select a resume.");
    }

    if (file.size > 10 * 1024 * 1024) {
        throw new Error("Maximum file size is 10 MB.");
    }

    const extension = file.name
        .split(".").pop().toLowerCase();

    if (extension === "txt") {
        return await file.text();
    }

    const buffer = await file.arrayBuffer();

    if (extension === "pdf") {

        if (!window.pdfjsLib) {
            throw new Error("PDF library unavailable.");
        }

        const pdf = await pdfjsLib.getDocument({
            data: buffer
        }).promise;

        let text = "";

        for (let i = 1; i <= pdf.numPages; i++) {

            const page = await pdf.getPage(i);

            const content = await page.getTextContent();

            text += content.items
                .map(item => item.str)
                .join(" ") + "\n";

        }

        return text;

    }

    if (extension === "docx") {

        if (!window.mammoth) {
            throw new Error("DOCX library unavailable.");
        }

        const result = await mammoth.extractRawText({
            arrayBuffer: buffer
        });

        return result.value;

    }

    throw new Error("Unsupported file format.");

}

// Text Normalization

function normalize(text) {

    return text.toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

}

// Skill Detection

function hasSkill(text, skill) {

    const escaped = normalize(skill)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const pattern = new RegExp(
        "(^|[^a-z0-9])" +
        escaped +
        "($|[^a-z0-9])",
        "i"
    );

    return pattern.test(normalize(text));

}

function findSkills(text, skills) {

    return skills.filter(skill => hasSkill(text, skill));

}

// Automatic Role Classification

function classifyResume(text) {

    const matches = roles.map(role => {

        const skills = findSkills(text, roleKeywords[role]);

        return {
            role,
            skills,
            score: skills.length / roleKeywords[role].length
        };

    });

    matches.sort((a, b) => b.score - a.score);

    if (!matches[0].skills.length) {

        return {
            role: "General Candidate",
            alternatives: []
        };

    }

    return {
        role: matches[0].role,
        alternatives: matches
            .slice(1, 3)
            .filter(item => item.skills.length)
            .map(item => item.role)
    };

}

// Resume Grading

function getGrade(score) {

    if (score >= 90) return "A+";
    if (score >= 80) return "A";
    if (score >= 70) return "B";
    if (score >= 60) return "C";
    if (score >= 40) return "D";

    return "F";

}

// Resume Analysis
// Scores measure detected keyword coverage,
// not actual ability or hiring probability.

function analyzeResume(text, job = null) {

    if (!text.trim()) {
        throw new Error(
            "No readable text found. Scanned PDFs need OCR."
        );
    }

    const classification = classifyResume(text);

    const role = job
        ? job.role
        : classification.role;

    const requiredSkills = job
        ? job.skills
        : roleKeywords[role] || [];

    const allSkills = [
        ...new Set(Object.values(roleKeywords).flat())
    ];

    const detected = findSkills(text, allSkills);

    const matched = findSkills(text, requiredSkills);

    const missing = requiredSkills.filter(
        skill => !matched.includes(skill)
    );

    const coverage = requiredSkills.length
        ? matched.length / requiredSkills.length
        : 0;

    const stopWords = new Set([
        "the", "and", "for", "with", "you",
        "are", "our", "will", "this", "that",
        "have", "from", "your", "looking"
    ]);

    const jdWords = job
        ? [...new Set(
            normalize(job.description)
                .split(/[^a-z0-9+#.]+/)
                .filter(word =>
                    word.length > 2 && !stopWords.has(word)
                )
        )]
        : [];

    const relevance = jdWords.length
        ? jdWords.filter(word => hasSkill(text, word)).length
            / jdWords.length
        : coverage;

    const skillScore = Math.round(coverage * 70);

    const relevanceScore = Math.round(relevance * 30);

    const score = Math.min(
        100,
        skillScore + relevanceScore
    );

    return {
        role,
        suggestedRole: classification.role,
        alternatives: classification.alternatives,
        skills: detected,
        matched,
        missing,
        score,
        grade: getGrade(score),
        skillScore,
        relevanceScore
    };

}

// Create Job Opening

function createJob(event) {

    event.preventDefault();

    if (currentUser?.role !== "recruiter") return;

    const role = $("jobRole").value;

    const description = $("jobDescription").value.trim();

    const skills = [...new Set(
        $("jobSkills").value
            .split(",")
            .map(skill => skill.trim().toLowerCase())
            .filter(Boolean)
    )];

    if (!description || !skills.length) {

        $("jobMessage").textContent =
            "Enter a description and required skills.";

        return;

    }

    jobs.push({
        id: newId(),
        recruiterId: currentUser.id,
        role,
        description,
        skills
    });

    saveData();

    event.target.reset();

    $("jobMessage").textContent =
        "Job published successfully.";

    renderRecruiter();

}

// Bulk Resume Upload

async function bulkAnalyze() {

    if (currentUser?.role !== "recruiter") return;

    const recruiterId = currentUser.id;

    const files = [...$("bulkFiles").files];

    if (!files.length) {

        $("bulkMessage").textContent =
            "Please upload resumes first.";

        return;

    }

    let completed = 0;
    const errors = [];

    for (const file of files) {

        try {

            const text = await extractText(file);

            if (currentUser?.id !== recruiterId) return;

            const result = analyzeResume(text);

            applications.push({
                id: newId(),
                recruiterId,
                applicantId: null,
                name: file.name.replace(/\.[^.]+$/, ""),
                email: "",
                fileName: file.name,
                ...result,
                status: "Pending",
                reason: "",
                date: new Date().toISOString()
            });

            completed++;

        } catch (error) {

            errors.push(file.name + ": " + error.message);

        }

    }

    saveData();

    $("bulkFiles").value = "";

    $("bulkMessage").textContent =
        completed + " resumes categorized and graded. " +
        errors.join(" | ");

    renderRecruiter();

}

// Applicant Submission

async function submitApplication(event) {

    event.preventDefault();

    if (currentUser?.role !== "applicant") return;

    const applicant = currentUser;

    const job = jobs.find(
        job => job.id === $("availableJobs").value
    );

    const file = $("applicantResume").files[0];

    if (!job || !file) {

        $("applicationMessage").textContent =
            "Select a job and upload a resume.";

        return;

    }

    if (applications.some(application =>
        application.applicantId === applicant.id &&
        application.jobId === job.id
    )) {

        $("applicationMessage").textContent =
            "You already applied for this job.";

        return;

    }

    try {

        const text = await extractText(file);

        if (currentUser?.id !== applicant.id) return;

        const result = analyzeResume(text, job);

        applications.push({
            id: newId(),
            applicantId: applicant.id,
            recruiterId: job.recruiterId,
            jobId: job.id,
            name: applicant.name,
            email: applicant.email,
            fileName: file.name,
            ...result,
            status: "Pending",
            reason: "",
            date: new Date().toISOString()
        });

        saveData();

        event.target.reset();

        $("applicationMessage").textContent =
            "Application submitted successfully.";

        renderApplicant();

    } catch (error) {

        $("applicationMessage").textContent =
            error.message;

    }

}

// Application Status

function statusClass(status) {

    if (status === "Selected") return "selected";

    if (status === "Not selected") return "rejected";

    return "pending";

}

function skillTags(skills, missing = false) {

    return skills.length
        ? skills.map(skill =>
            `<span class="skill ${missing ? "missing-skill" : ""}">
                ${safe(skill)}
            </span>`
        ).join("")
        : "None detected";

}

// Recruiter Applications

function recruiterApplications() {

    if (currentUser?.role !== "recruiter") return [];

    return applications.filter(application =>
        application.recruiterId === currentUser.id
    );

}

// Recruiter Dashboard

function renderRecruiter() {

    if (currentUser?.role !== "recruiter") return;

    const data = recruiterApplications();

    $("totalResumes").textContent = data.length;

    $("selectedResumes").textContent =
        data.filter(a => a.status === "Selected").length;

    $("rejectedResumes").textContent =
        data.filter(a => a.status === "Not selected").length;

    $("pendingResumes").textContent =
        data.filter(a => a.status === "Pending").length;

    const role = $("roleFilter").value;

    const status = $("statusFilter").value;

    const search = $("searchCandidate").value
        .trim().toLowerCase();

    const filtered = data.filter(application => {

        const roleMatch =
            role === "all" || application.role === role;

        const statusMatch =
            status === "all" || application.status === status;

        const searchMatch =
            application.name.toLowerCase().includes(search) ||
            application.role.toLowerCase().includes(search);

        return roleMatch && statusMatch && searchMatch;

    }).sort((a, b) =>
        a.role.localeCompare(b.role) || b.score - a.score
    );

    $("candidateTable").innerHTML = filtered.length

        ? filtered.map(application => `

            <tr>

                <td>
                    <strong>${safe(application.name)}</strong>
                    <br>
                    <small>${safe(application.email)}</small>
                </td>

                <td>${safe(application.role)}</td>

                <td>${application.score}%</td>

                <td>
                    <span class="grade">
                        ${safe(application.grade)}
                    </span>
                </td>

                <td>
                    ${skillTags(application.skills.slice(0, 5))}
                </td>

                <td>
                    <span class="status ${statusClass(application.status)}">
                        ${safe(application.status)}
                    </span>
                </td>

                <td>
                    ${safe(application.reason || "Awaiting review")}
                </td>

                <td>
                    <button class="secondary"
                        onclick="openDecision('${application.id}')">
                        Review
                    </button>
                </td>

            </tr>

        `).join("")

        : `<tr><td colspan="8" class="empty">
            No matching applications.
           </td></tr>`;

    $("recruiterJobs").innerHTML = jobs
        .filter(job => job.recruiterId === currentUser.id)
        .map(job => jobCard(job))
        .join("") || "<p>No jobs published yet.</p>";

    $("emailOutbox").innerHTML = notifications
        .filter(note => note.recruiterId === currentUser.id)
        .map(note => notificationCard(note))
        .join("") || "<p>No email previews yet.</p>";

    renderCharts(data);

}

// Open Recruiter Decision Modal

function openDecision(id) {

    const application = recruiterApplications()
        .find(application => application.id === id);

    if (!application) return;

    $("decisionId").value = application.id;

    $("reviewCandidate").textContent =
        application.name + " | " +
        application.role + " | Score: " +
        application.score + "%";

    $("decisionStatus").value = application.status;

    $("decisionReason").value = application.reason;

    $("decisionMessage").textContent = "";

    $("decisionModal").showModal();

}

// Save Recruiter Decision

function saveDecision(event) {

    event.preventDefault();

    const application = recruiterApplications()
        .find(a => a.id === $("decisionId").value);

    if (!application) return;

    const status = $("decisionStatus").value;

    const reason = $("decisionReason").value.trim();

    if (status === "Not selected" && !reason) {

        $("decisionMessage").textContent =
            "A rejection reason is mandatory.";

        return;

    }

    const oldStatus = application.status;

    application.status = status;
    application.reason = reason;

    if (
        oldStatus !== status &&
        application.applicantId &&
        status !== "Pending"
    ) {

        createNotification(application);

    }

    saveData();

    $("decisionModal").close();

    renderRecruiter();

}

// Simulated Automatic Email

function createNotification(application) {

    const selected = application.status === "Selected";

    const subject = selected
        ? "Congratulations! Application selected"
        : "Update regarding your application";

    const body = selected

        ? `Dear ${application.name},

Congratulations! Your application for the position of ${application.role} has been selected for the next recruitment stage.

Our recruitment team will contact you regarding further steps.

Regards,
SmartHire Recruitment Team`

        : `Dear ${application.name},

Thank you for applying for the position of ${application.role}.

Your application was not selected at this stage.

Recruiter feedback:
${application.reason}

You can view your skill-gap report in your applicant dashboard.

Regards,
SmartHire Recruitment Team`;

    notifications.unshift({
        id: newId(),
        applicationId: application.id,
        applicantId: application.applicantId,
        recruiterId: application.recruiterId,
        email: application.email,
        subject,
        body,
        deliveryStatus: "Preview only - not sent",
        date: new Date().toISOString()
    });

}

// Notification Card

function notificationCard(note) {

    return `
        <div class="notification">

            <h3>${safe(note.subject)}</h3>

            <small>To: ${safe(note.email)}</small>

            <p>${safe(note.body)}</p>

            <small>${safe(note.deliveryStatus)}</small>

        </div>
    `;

}

// Job Card

function jobCard(job) {

    return `
        <div class="job-card">

            <h3>${safe(job.role)}</h3>

            <p>${safe(job.description)}</p>

            <strong>Required skills</strong>

            <div>${skillTags(job.skills)}</div>

        </div>
    `;

}

// Applicant Dashboard

function renderApplicant() {

    if (currentUser?.role !== "applicant") return;

    $("applicantWelcome").textContent =
        "Welcome, " + currentUser.name;

    const mine = applications.filter(application =>
        application.applicantId === currentUser.id
    );

    $("myTotal").textContent = mine.length;

    $("mySelected").textContent =
        mine.filter(a => a.status === "Selected").length;

    $("myRejected").textContent =
        mine.filter(a => a.status === "Not selected").length;

    $("myPending").textContent =
        mine.filter(a => a.status === "Pending").length;

    $("availableJobs").innerHTML =
        '<option value="">Choose a job</option>' +
        jobs.map(job =>
            `<option value="${job.id}">
                ${safe(job.role)}
            </option>`
        ).join("");

    $("jobListings").innerHTML =
        jobs.map(job => jobCard(job)).join("") ||
        "<p>No job openings available yet.</p>";

    $("myApplications").innerHTML = mine.length

        ? mine.map(application => `

            <div class="application-card">

                <div class="application-header">

                    <h3>${safe(application.role)}</h3>

                    <span class="status ${statusClass(application.status)}">
                        ${safe(application.status)}
                    </span>

                </div>

                <p>Resume: ${safe(application.fileName)}</p>

                <h2>
                    ${application.score}/100
                    <span class="grade">
                        Grade ${safe(application.grade)}
                    </span>
                </h2>

                <div class="score-track">
                    <div class="score-fill"
                        style="width:${application.score}%">
                    </div>
                </div>

                <p>
                    Required skill coverage:
                    ${application.skillScore}/70
                </p>

                <p>
                    Description relevance:
                    ${application.relevanceScore}/30
                </p>

                <h3>Detected skills</h3>

                <div>${skillTags(application.skills)}</div>

                <h3>Required skills not detected</h3>

                <div>
                    ${skillTags(application.missing, true)}
                </div>

                <p>
                    Suggested role:
                    ${safe(application.suggestedRole)}
                </p>

                <p>
                    Alternative roles:
                    ${safe(application.alternatives.join(", ") || "None")}
                </p>

                ${application.status === "Not selected" ? `

                    <div class="feedback-box">

                        <h3>Why you were not selected</h3>

                        <p>${safe(application.reason)}</p>

                        <h3>Recommended improvements</h3>

                        <p>
                            ${application.missing.length
                                ? "Develop and demonstrate relevant skills in: " +
                                    safe(application.missing.join(", "))
                                : "Review the recruiter feedback and improve your relevant project descriptions."
                            }
                        </p>

                    </div>

                ` : application.status === "Selected" ? `

                    <div class="success-box">

                        <h3>Congratulations!</h3>

                        <p>
                            You have been selected for the next
                            recruitment stage.
                        </p>

                        <p>${safe(application.reason)}</p>

                    </div>

                ` : `

                    <div class="feedback-box">
                        Your application is awaiting recruiter review.
                    </div>

                `}

                <small>
                    Scores are based on detected resume keywords.
                    Missing keywords do not prove missing abilities.
                </small>

            </div>

        `).join("")

        : "<p>No applications submitted yet.</p>";

    $("myNotifications").innerHTML = notifications

        .filter(note => note.applicantId === currentUser.id)

        .map(note => notificationCard(note))

        .join("") || "<p>No notifications yet.</p>";

}

// Dashboard Charts

function renderCharts(data) {

    if (!window.Chart) return;

    const counts = {};

    data.forEach(application => {

        counts[application.role] =
            (counts[application.role] || 0) + 1;

    });

    const colors = [
        "#C4B5FD",
        "#BFDBFE",
        "#BBF7D0",
        "#FBCFE8",
        "#FED7AA",
        "#FDE68A",
        "#A5F3FC"
    ];

    if (roleChart) roleChart.destroy();

    if (statusChart) statusChart.destroy();

    roleChart = new Chart($("roleChart"), {

        type: "bar",

        data: {
            labels: Object.keys(counts),
            datasets: [{
                label: "Resumes",
                data: Object.values(counts),
                backgroundColor: Object.keys(counts)
                    .map((_, index) =>
                        colors[index % colors.length]
                    ),
                borderRadius: 7
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: "y",
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { precision: 0 }
                }
            }
        }

    });

    statusChart = new Chart($("statusChart"), {

        type: "doughnut",

        data: {

            labels: [
                "Selected",
                "Not selected",
                "Pending"
            ],

            datasets: [{

                data: [
                    data.filter(a => a.status === "Selected").length,
                    data.filter(a => a.status === "Not selected").length,
                    data.filter(a => a.status === "Pending").length
                ],

                backgroundColor: [
                    "#BBF7D0",
                    "#FBCFE8",
                    "#FED7AA"
                ],

                borderWidth: 2,
                borderColor: "#FFFFFF"

            }]

        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "65%",
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }

    });

}

// Export CSV

function exportCSV() {

    const data = recruiterApplications();

    if (!data.length) {

        alert("No applications to export.");

        return;

    }

    const rows = [[
        "Candidate",
        "Email",
        "Role",
        "Score",
        "Grade",
        "Status",
        "Reason",
        "Skills",
        "Missing Skills"
    ]];

    data.forEach(application => {

        rows.push([
            application.name,
            application.email,
            application.role,
            application.score,
            application.grade,
            application.status,
            application.reason,
            application.skills.join("; "),
            application.missing.join("; ")
        ]);

    });

    const csv = rows.map(row => row.map(value => {

        let text = String(value ?? "");

        // Reduce spreadsheet formula injection risk.

        if (/^\s*[=+\-@]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';

    }).join(",")).join("\n");

    const blob = new Blob(
        [csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "SmartHire_Applications.csv";

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

}

// Initialize Job Role Options

$("jobRole").innerHTML = roles.map(role =>
    `<option value="${safe(role)}">${safe(role)}</option>`
).join("");

$("roleFilter").innerHTML +=
    [...roles, "General Candidate"].map(role =>
        `<option value="${safe(role)}">${safe(role)}</option>`
    ).join("");

// Start Application

showPage("loginPage");
