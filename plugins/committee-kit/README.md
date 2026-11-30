# Committee kit

Routines for the secretary of a volunteer-run club. Each one takes rough input and gives back a draft to check. Nothing is ever sent for you.

## What to say

| Say this | You get |
| --- | --- |
| "Set up our branch" | A branch profile the other routines read. Do this first. |
| "Catch me up" | One page: what needs an answer, what people asked, what is not done, what is coming |
| "Write up these minutes" + your notes | Minutes in your format, with an action table |
| "Draft the agenda for next meeting" | Agenda with carried-over actions and timings |
| "Here are the replies. Who is coming?" | Who is coming, apologies, and questions for the agenda |
| "Chase the actions" | One short, kind reminder per person |
| "Help me do my actions" | A draft of the email, booking or rota each job needs |
| "Email parents about the rally on the 14th" | A clear email and a short WhatsApp version |
| "Do the helper rota for camp" | A rota with the gaps marked |
| "Prepare the annual meeting" | Notice, agenda, review of the year, running order |
| "Where do we keep the camp risk assessment?" | The document, or where it is and who has it |
| "Set up our standing jobs" | Jobs it does on a schedule, each one drafts only |
| "I'm stepping down, write the handover" | A guide to the role, and a checked map of where everything is |

## Install

Follow the setup guide: https://michaelcpattinson-star.github.io/committee-kit/

Or, in Claude Code:

    /plugin install committee-kit --marketplace michaelcpattinson-star/committee-kit

## What never goes in

Member lists or anything from the membership system. Medical or emergency contact forms. Safeguarding concerns, complaints or discipline. Bank details or what a family owes. Confidential committee items. Each routine checks for these and stops.

## How it is set up

This is an ordinary small-team Claude setup. The branch has a Claude Team organisation with at least 2 seats. What the kit adds is the club routines, ready to use.

- The chair or District Commissioner is the owner. The secretary has the other seat. More seats can be added for the treasurer or a rally secretary.
- The kit is installed for the whole organisation, so everyone with a seat has the same routines.
- One shared project, "Committee", visible to the organisation, holds the branch profile. Nothing the branch needs sits in a private project.
- The branch's papers stay where they already are. Where that store can be connected, it is.
- When someone steps down the owner removes them and invites the next person into the same seat. The kit, the project and the profile are still there.

## Setup session (for whoever installs it, about an hour)

1. Before the session: the committee has minuted its agreement to the trial and the data rules, and named the owner and the people who get a seat.
2. The owner creates the Team organisation with 2 seats and invites the secretary. Each person signs in as themselves. Logins are never shared.
3. Check in the organisation's privacy settings that content is not used for model training (this is the default on Team).
4. Install the kit for the organisation.
5. Create the "Committee" project and set it visible to the organisation.
6. Connect the store the branch already uses for its papers, if it can be connected. Do not create a new folder structure.
7. Add 2 or 3 past sets of minutes and one past email to parents.
8. Say "Set up our branch" and answer the questions, including where everything lives today. Add the profile it produces to the Committee project.
9. Do one real job together: write up the last meeting's minutes from the secretary's own notes, saved where minutes are normally kept.
10. Leave the "What to say" table above printed or pinned.
11. Book a 15 minute check-in for 2 weeks later. Ask what was used, what was not and why.
