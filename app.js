
// ==========================================
// SUPABASE CONFIGURATION
// ==========================================

const SUPABASE_URL = "https://qkvpjxqaigzhopgnnmyk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_9lM2SCTM7ulvzEY88r2VHA__0ERGZ-6";

const ready =
    SUPABASE_URL.startsWith("https://") &&
    SUPABASE_ANON_KEY.length > 20;

const sb = ready
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const $ = id => document.getElementById(id);

let user = null;
let photoFile = null;
let loading = false;


// ==========================================
// INITIAL SETUP
// ==========================================

if (!ready) {
    $("setup").classList.remove("hidden");
}

function msg(id, message, success = false) {
    $(id).textContent = message;
    $(id).style.color = success ? "#24734d" : "#a04454";
}


// ==========================================
// AUTHENTICATION TABS
// ==========================================

function tab(which) {
    $("signup").classList.toggle("hidden", which !== "signup");
    $("login").classList.toggle("hidden", which !== "login");

    $("showSignup").classList.toggle("selected", which === "signup");
    $("showLogin").classList.toggle("selected", which === "login");

    msg("authMsg", "");
}

$("showSignup").onclick = () => tab("signup");
$("showLogin").onclick = () => tab("login");


// ==========================================
// SIGNUP
// ==========================================

$("signup").onsubmit = async e => {
    e.preventDefault();

    if (!sb) {
        return msg("authMsg", "Complete Supabase setup first.");
    }

    const username = $("username").value.trim().toLowerCase();
    const email = $("email").value.trim();
    const password = $("password").value;
    const fullName = $("name").value.trim();

    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        return msg(
            "authMsg",
            "Username must contain 3–24 letters, numbers or underscores."
        );
    }

    if (password.length < 6) {
        return msg("authMsg", "Password must contain at least 6 characters.");
    }

    try {
        const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username: username,
                    full_name: fullName
                }
            }
        });

        if (error) throw error;

        if (!data.session) {
            msg(
                "authMsg",
                "Account created! Please confirm your email and then log in.",
                true
            );
        } else {
            await load();
        }

    } catch (error) {
        msg("authMsg", error.message);
    }
};


// ==========================================
// LOGIN
// ==========================================

$("login").onsubmit = async e => {
    e.preventDefault();

    if (!sb) {
        return msg("authMsg", "Complete Supabase setup first.");
    }

    try {
        const { error } = await sb.auth.signInWithPassword({
            email: $("loginEmail").value.trim(),
            password: $("loginPassword").value
        });

        if (error) throw error;

        await load();

    } catch (error) {
        msg("authMsg", error.message);
    }
};


// ==========================================
// FORGOT PASSWORD
// ==========================================

$("forgot").onclick = async () => {

    const email = $("loginEmail").value.trim();

    if (!email) {
        return msg("authMsg", "Enter your email first.");
    }

    try {
        const { error } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: location.origin
        });

        if (error) throw error;

        msg("authMsg", "Password reset email sent.", true);

    } catch (error) {
        msg("authMsg", error.message);
    }
};


// ==========================================
// LOGOUT
// ==========================================

$("logout").onclick = async () => {

    const { error } = await sb.auth.signOut();

    if (error) {
        return msg("appMsg", error.message);
    }

    user = null;

    $("dashboard").classList.add("hidden");
    $("auth").classList.remove("hidden");
};


// ==========================================
// LOAD USER PROFILE
// ==========================================

async function load() {

    if (!sb || loading) return;

    loading = true;

    try {

        const { data: { user: currentUser }, error: authError } =
            await sb.auth.getUser();

        if (authError) throw authError;

        if (!currentUser) return;

        user = currentUser;

        $("auth").classList.add("hidden");
        $("dashboard").classList.remove("hidden");

        const { data: profile, error } = await sb
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (error) throw error;

        $("displayName").textContent =
            profile.full_name || profile.username;

        $("uid").textContent = user.id;

        $("from").value =
            profile.full_name || profile.username || "";

        if (profile.photo_path) {
            await showPhoto(profile.photo_path);
        }

        await listCards();

    } catch (error) {

        msg("appMsg", error.message);

    } finally {
        loading = false;
    }
}


// ==========================================
// PROFILE PHOTO
// ==========================================

async function showPhoto(path) {

    const { data, error } = await sb
        .storage
        .from("user-photos")
        .createSignedUrl(path, 3600);

    if (!error && data) {

        $("preview").src = data.signedUrl;

        $("preview").classList.remove("hidden");
        $("placeholder").classList.add("hidden");
    }
}


$("photo").onchange = e => {

    const file = e.target.files[0];

    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
        return msg("appMsg", "Image must be 5 MB or smaller.");
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        return msg("appMsg", "Choose JPG, PNG or WebP.");
    }

    photoFile = file;

    $("preview").src = URL.createObjectURL(file);

    $("preview").classList.remove("hidden");
    $("placeholder").classList.add("hidden");
};


// ==========================================
// SAVE PROFILE PHOTO
// ==========================================

async function savePhoto() {

    if (!photoFile) return null;

    const ext = photoFile.name.split(".").pop().toLowerCase();

    const path =
        user.id + "/" + crypto.randomUUID() + "." + ext;

    const { error: uploadError } = await sb
        .storage
        .from("user-photos")
        .upload(path, photoFile, {
            contentType: photoFile.type
        });

    if (uploadError) throw uploadError;

    const { error: updateError } = await sb
        .from("profiles")
        .update({ photo_path: path })
        .eq("id", user.id);

    if (updateError) throw updateError;

    photoFile = null;

    return path;
}


// ==========================================
// GREETING CARD PREVIEW
// ==========================================

function preview() {

    $("pTitle").textContent =
        $("title").value || "A little note for you";

    $("pBody").textContent = $("body").value;

    $("pFrom").textContent =
        $("from").value || "Your name";

    $("card").className = "card " + $("theme").value;
}

["title", "body", "from", "theme"].forEach(id => {

    $(id).addEventListener("input", preview);

});


// ==========================================
// SAVE GREETING CARD
// ==========================================

$("save").onclick = async () => {

    if (!user) {
        return msg("appMsg", "Please log in first.");
    }

    try {

        $("save").disabled = true;

        const path = await savePhoto();

        const { error } = await sb
            .from("greeting_cards")
            .insert({
                user_id: user.id,
                title: $("title").value,
                message: $("body").value,
                sender: $("from").value,
                theme: $("theme").value,
                photo_path: path
            });

        if (error) throw error;

        msg("appMsg", "Card saved to your account.", true);

        await listCards();

    } catch (error) {

        msg("appMsg", error.message);

    } finally {

        $("save").disabled = false;

    }
};


// ==========================================
// LIST SAVED CARDS
// ==========================================

async function listCards() {

    const { data, error } = await sb
        .from("greeting_cards")
        .select("id,title,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        return msg("appMsg", error.message);
    }

    const box = $("cards");

    box.innerHTML = "";

    if (!data || data.length === 0) {
        box.textContent = "No saved cards yet.";
        return;
    }

    data.forEach(card => {

        const row = document.createElement("div");

        row.className = "saved-item";

        const title = document.createElement("b");

        title.textContent = card.title || "Untitled";

        const date = document.createElement("small");

        date.textContent =
            " · " + new Date(card.created_at).toLocaleDateString();

        const del = document.createElement("button");

        del.className = "link";
        del.textContent = "Delete";

        del.onclick = async () => {

            if (!confirm("Delete this greeting card?")) return;

            const { error } = await sb
                .from("greeting_cards")
                .delete()
                .eq("id", card.id);

            if (error) {
                msg("appMsg", error.message);
            } else {
                await listCards();
            }
        };

        row.append(title, date, del);

        box.append(row);

    });
}


// ==========================================
// DOWNLOAD GREETING CARD
// ==========================================

$("download").onclick = async () => {

    const canvas = document.createElement("canvas");

    canvas.width = 900;
    canvas.height = 1100;

    const c = canvas.getContext("2d");

    const theme = $("theme").value;

    const colors = theme === "night"
        ? ["#1c2344", "#45416f"]
        : theme === "sun"
            ? ["#fff4c9", "#f8d99b"]
            : ["#fff0f1", "#f4dce9"];

    const gradient = c.createLinearGradient(0, 0, 900, 1100);

    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);

    c.fillStyle = gradient;

    c.fillRect(0, 0, 900, 1100);

    c.textAlign = "center";

    c.fillStyle = theme === "night" ? "white" : "#55364a";

    c.font = "34px Georgia";

    c.fillText("✦  ✧  ✦", 450, 90);

    const img = $("preview");

    if (!img.classList.contains("hidden") && img.complete && img.naturalWidth) {

        c.save();

        c.beginPath();
        c.arc(450, 330, 155, 0, Math.PI * 2);
        c.clip();

        const scale = Math.max(
            310 / img.naturalWidth,
            310 / img.naturalHeight
        );

        c.drawImage(
            img,
            450 - img.naturalWidth * scale / 2,
            330 - img.naturalHeight * scale / 2,
            img.naturalWidth * scale,
            img.naturalHeight * scale
        );

        c.restore();
    }

    c.font = "bold 52px Georgia";

    c.fillText(
        $("title").value || "A little note for you",
        450,
        590,
        800
    );

    c.font = "italic 31px Georgia";

    wrap(c, $("body").value, 450, 680, 740, 48);

    c.font = "25px Arial";

    c.fillText(
        "With love, " + $("from").value,
        450,
        990
    );

    const link = document.createElement("a");

    link.download = "my-greeting-card.png";

    link.href = canvas.toDataURL("image/png");

    link.click();
};


// ==========================================
// TEXT WRAPPING
// ==========================================

function wrap(c, text, x, y, maxWidth, lineHeight) {

    let line = "";

    for (const word of text.split(/\s+/)) {

        const test = line ? line + " " + word : word;

        if (c.measureText(test).width > maxWidth && line) {

            c.fillText(line, x, y);

            line = word;

            y += lineHeight;

        } else {

            line = test;

        }
    }

    if (line) {
        c.fillText(line, x, y);
    }
}


// ==========================================
// AUTHENTICATION STATE
// ==========================================

if (sb) {

    sb.auth.onAuthStateChange((event, session) => {

        if (session?.user) {
            load();
        } else if (event === "SIGNED_OUT") {

            user = null;

            $("dashboard").classList.add("hidden");
            $("auth").classList.remove("hidden");

        }

    });

    load();
}
