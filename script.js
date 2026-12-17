const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

document.getElementById("year").textContent = new Date().getFullYear();

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

document
  .querySelectorAll(".reveal")
  .forEach((section) => revealObserver.observe(section));

// ===================================
// SUPABASE - COMMENT SYSTEM
// ===================================

// 1. Thông tin kết nối Supabase
const SUPABASE_URL = " https://fgjuajsdvigixmvepwip.supabase.co";
const SUPABASE_KEY = "sb_publishable_cEOh0n5-1pmGG7-8Vo5t2A_FwztEdUg";

// 2. Khởi tạo kết nối
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 3. Lấy các phần tử HTML
const commentForm = document.getElementById("comment-form");
const commentName = document.getElementById("comment-name");
const commentContent = document.getElementById("comment-content");
const commentList = document.getElementById("comment-list");
const commentMessage = document.getElementById("comment-message");
const commentSubmit = document.getElementById("comment-submit");

// 4. Hiển thị danh sách bình luận
async function loadComments() {
  const { data, error } = await supabaseClient
    .from("comments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    commentList.textContent = "Không thể tải nhận xét. Vui lòng thử lại.";
    console.error(error);
    return;
  }

  renderComments(data);
}

// 5. Tạo giao diện từng bình luận
function renderComments(comments) {
  commentList.replaceChildren();

  if (!comments || comments.length === 0) {
    commentList.textContent = "Chưa có nhận xét nào. Hãy là người đầu tiên!";
    return;
  }

  comments.forEach((comment) => {
    const item = document.createElement("article");
    item.className = "comment-item";

    const header = document.createElement("div");
    header.className = "comment-header";

    const avatar = document.createElement("div");
    avatar.className = "comment-avatar";
    avatar.textContent = comment.name.charAt(0).toUpperCase();

    const info = document.createElement("div");

    const name = document.createElement("div");
    name.className = "comment-name";
    name.textContent = comment.name;

    const date = document.createElement("div");
    date.className = "comment-date";
    date.textContent = new Date(comment.created_at).toLocaleString("vi-VN");

    const content = document.createElement("div");
    content.className = "comment-content";
    content.textContent = comment.content;

    info.append(name, date);
    header.append(avatar, info);
    item.append(header, content);

    commentList.appendChild(item);
  });
}

// 6. Xử lý gửi bình luận
commentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = commentName.value.trim();
  const content = commentContent.value.trim();

  if (name.length < 2 || name.length > 50) {
    commentMessage.textContent = "Tên phải có từ 2 đến 50 ký tự.";
    return;
  }

  if (content.length < 1 || content.length > 1000) {
    commentMessage.textContent = "Nội dung không được vượt quá 1000 ký tự.";
    return;
  }

  commentSubmit.disabled = true;
  commentSubmit.textContent = "Đang gửi...";
  commentMessage.textContent = "";

  const { error } = await supabaseClient
    .from("comments")
    .insert([{ name, content }]);

  if (error) {
    console.error(error);
    commentMessage.textContent = "Gửi nhận xét thất bại. Vui lòng thử lại.";
  } else {
    commentForm.reset();
    commentMessage.textContent = "Gửi nhận xét thành công!";

    // Tải lại danh sách để hiện bình luận mới
    await loadComments();
  }

  commentSubmit.disabled = false;
  commentSubmit.textContent = "Gửi nhận xét ↗";
});

// 7. Tự động tải bình luận khi mở website
loadComments();

// 8. Nhận bình luận mới từ những khách truy cập khác
supabaseClient
  .channel("public-comments")
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "comments",
    },
    () => {
      loadComments();
    },
  )
  .subscribe();
