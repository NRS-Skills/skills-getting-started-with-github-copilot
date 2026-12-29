document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let activitiesRequestGeneration = 0;

  // Function to fetch activities from API
  async function fetchActivities(focusAfterRemoval = null) {
    const requestGeneration = ++activitiesRequestGeneration;
    try {
      const response = await fetch("/activities");
      const activities = await response.json();
      if (requestGeneration !== activitiesRequestGeneration) return;
      const restoreFocus = focusAfterRemoval && focusAfterRemoval.shouldRestore();
      let focusTarget = null;

      // Clear existing activity content before rendering fresh data
      const selectedActivity = activitySelect.value;
      activitiesList.innerHTML = "";
      activitySelect.querySelectorAll("option:not(:first-child)").forEach((option) => {
        option.remove();
      });

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        if (restoreFocus && focusAfterRemoval.name === name) {
          focusTarget = activityCard.querySelector("h4");
          focusTarget.tabIndex = -1;
        }

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = `Participants (${details.participants.length})`;
        participantsSection.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        participantsList.className = "participants-list";

        details.participants.forEach((email, index) => {
          const participant = document.createElement("li");

          const participantEmail = document.createElement("span");
          participantEmail.textContent = email;
          participant.appendChild(participantEmail);

          const deleteButton = document.createElement("button");
          deleteButton.type = "button";
          deleteButton.className = "delete-participant";
          deleteButton.textContent = "\u00D7";
          deleteButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
          deleteButton.title = "Unregister participant";
          if (restoreFocus && focusAfterRemoval.name === name &&
              index === Math.min(focusAfterRemoval.index, details.participants.length - 1)) {
            focusTarget = deleteButton;
          }
          deleteButton.addEventListener("click", async () => {
            const wasFocused = document.activeElement === deleteButton;
            deleteButton.disabled = true;
            const disabledFocus = document.activeElement;
            const shouldRestore = () => wasFocused &&
              (document.activeElement === disabledFocus || document.activeElement === deleteButton);

            try {
              const response = await fetch(
                `/activities/${encodeURIComponent(name)}/unregister?email=${encodeURIComponent(email)}`,
                { method: "DELETE" }
              );
              const result = await response.json();

              if (!response.ok) {
                throw new Error(result.detail || "Failed to unregister participant");
              }

              messageDiv.textContent = result.message;
              messageDiv.className = "success";
              await fetchActivities({ name, index, shouldRestore });
            } catch (error) {
              messageDiv.textContent = error.message;
              messageDiv.className = "error";
              deleteButton.disabled = false;
              if (shouldRestore() && deleteButton.isConnected) {
                deleteButton.focus();
              }
            }

            messageDiv.classList.remove("hidden");
            setTimeout(() => messageDiv.classList.add("hidden"), 5000);
          });

          participant.appendChild(deleteButton);
          participantsList.appendChild(participant);
        });

        if (details.participants.length === 0) {
          const emptyMessage = document.createElement("li");
          emptyMessage.className = "participants-empty";
          emptyMessage.textContent = "No participants yet";
          participantsList.appendChild(emptyMessage);
        }

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
        if (name === selectedActivity) {
          activitySelect.value = name;
        }
      });
      if (restoreFocus) {
        if (!focusTarget) {
          focusTarget = document.querySelector("#activities-container h3");
          focusTarget.tabIndex = -1;
        }
        focusTarget.focus();
      }
    } catch (error) {
      if (requestGeneration !== activitiesRequestGeneration) return;
      const restoreFocus = focusAfterRemoval && focusAfterRemoval.shouldRestore();
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      if (restoreFocus) {
        const heading = document.querySelector("#activities-container h3");
        heading.tabIndex = -1;
        heading.focus();
      }
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        await fetchActivities();
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
