document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message and reset selector
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;
        const participants = Array.isArray(details.participants) ? [...details.participants].sort() : [];
        const visibleParticipants = participants.slice(0, 3);
        const hiddenParticipants = participants.slice(3);

        const participantsPanel = document.createElement("div");
        participantsPanel.className = "participants-panel";

        const participantsLabel = document.createElement("span");
        participantsLabel.className = "participants-label";
        participantsLabel.textContent = "Participants";

        const participantList = document.createElement("div");
        participantList.className = "participants-list";

        if (!participants.length) {
          const emptyItem = document.createElement("div");
          emptyItem.className = "participants-empty";
          emptyItem.textContent = "No students signed up yet.";
          participantList.appendChild(emptyItem);
        } else {
          [...visibleParticipants, ...hiddenParticipants].forEach((email, index) => {
            const item = document.createElement("div");
            item.className = `participant-item ${index >= visibleParticipants.length ? "participant-hidden" : ""}`;

            const emailText = document.createElement("span");
            emailText.className = "participant-email";
            emailText.textContent = email;

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "participant-remove";
            removeButton.setAttribute("aria-label", `Remove ${email} from ${name}`);
            removeButton.innerHTML = "&times;";
            removeButton.addEventListener("click", async () => {
              try {
                const response = await fetch(
                  `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(email)}`,
                  { method: "DELETE" }
                );

                const result = await response.json();

                if (!response.ok) {
                  throw new Error(result.detail || "Unable to unregister participant.");
                }

                await fetchActivities();
                messageDiv.textContent = result.message;
                messageDiv.className = "success";
                messageDiv.classList.remove("hidden");
                setTimeout(() => messageDiv.classList.add("hidden"), 5000);
              } catch (error) {
                messageDiv.textContent = error.message || "Failed to unregister participant.";
                messageDiv.className = "error";
                messageDiv.classList.remove("hidden");
              }
            });

            item.appendChild(emailText);
            item.appendChild(removeButton);
            participantList.appendChild(item);
          });

          if (hiddenParticipants.length) {
            const toggleButton = document.createElement("button");
            toggleButton.type = "button";
            toggleButton.className = "participants-toggle";
            toggleButton.textContent = `+${hiddenParticipants.length} more`;
            toggleButton.addEventListener("click", () => {
              const expanded = participantList.classList.toggle("expanded");
              participantList.querySelectorAll(".participant-hidden").forEach((hiddenItem) => {
                hiddenItem.classList.toggle("hidden", !expanded);
              });
              toggleButton.textContent = expanded ? "Show less" : `+${hiddenParticipants.length} more`;
            });

            participantList.appendChild(toggleButton);
          }
        }

        participantsPanel.appendChild(participantsLabel);
        participantsPanel.appendChild(participantList);

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;
        activityCard.appendChild(participantsPanel);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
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
        await fetchActivities();
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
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
