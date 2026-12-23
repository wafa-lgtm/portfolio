// Optional recall quiz. The questions and answers are already in the page; this shows them and marks a choice.
const section = document.getElementById("recall");
if (section) {
  section.hidden = false;
  for (const question of section.querySelectorAll(".question")) {
    question.addEventListener("click", (e) => {
      if (!e.target.closest("button")) return;
      const chosen = e.target.closest(".option");
      for (const option of question.querySelectorAll(".option")) {
        const correct = "correct" in option.dataset;
        option.querySelector(".why").hidden = false;
        option.classList.toggle("right", correct);
        option.classList.toggle("wrong", option === chosen && !correct);
      }
      question.querySelector("[role=status]").textContent = chosen.querySelector(".why").textContent;
    });
  }
}
