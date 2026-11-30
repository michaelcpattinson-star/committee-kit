---
name: standing-jobs
description: >
  This skill should be used when the user asks to "set up our standing jobs", "set up a
  weekly check", "do this every week", "do this before every meeting", "automate this",
  "schedule this", or wants a committee job to run on its own on a schedule.
metadata:
  version: "0.1.0"
---

# Standing jobs

A standing job is something Claude does on a schedule without being asked: every Monday, a week before each meeting. Set these up only when the user asks. Every standing job prepares drafts and stops. None of them sends, books, pays or deletes.

## Steps

1. Check what is connected: shared files, diary, email. Read the branch profile for where things are kept. If a job needs a connection that is missing, say which one and that the owner switches it on in organisation settings. Offer the jobs that work without it.
2. Offer this short list and ask which they want and when. Offer no more than the user asks for.
   - Weekly catch-up: every Monday, run the catch-up routine and leave the page where the profile says summaries go, or as a draft email to the secretary. Needs: email, shared files and diary for the full version; works with fewer.
   - Weekly action check: read the action list in the latest minutes; for each action not marked done, prepare one short, kind reminder per person as a draft email (or as text to paste if email is not connected). Needs: shared files, and email for drafts.
   - Agenda a week ahead: a week before the next committee meeting in the diary, draft the agenda from the last minutes and the invitation to the committee. Needs: diary and shared files.
   - Rota gap check: two weeks before each rally or event in the diary, check the helper rota for gaps and draft the ask to parents. Needs: diary and shared files.
   - Termly check of where things are: go down the Where things are table and list what has moved, what only one person can reach, and what needs fixing. Needs nothing extra.
3. For each job chosen, write the instruction for the schedule in full, so it makes sense with no memory of this conversation. Every instruction must include, word for word: "Prepare drafts only. Do not send, book, pay for or delete anything. Follow the committee kit's data rules. If you see member records, medical details or a safeguarding matter, stop and say so." Include the branch name and where to save or leave the result.
4. If a scheduling tool is available, create the scheduled task with that instruction and with approval required before any action. If it is not, give the user the instruction as text to copy and tell them to open the Scheduled page in Claude and paste it in, choosing how often.
5. Finish with a plain list: each job, when it runs, what it needs, and where its drafts will appear. Tell the user how to stop one: delete it from the Scheduled page.

## Rules

- Never schedule a job that reads the membership system, bank records or a personal mailbox.
- A job that would email parents only ever leaves a draft. Say so when confirming it.
- If the committee has not agreed to connect email, do not create a job that needs it. Offer the paste-in version.
- Suggest starting with one job for a month before adding more.

## Data rules (apply every time, before anything else)

This kit is used by volunteer clubs whose members are children. Check the input against these rules before drafting.

Never work with:
- Exports or screenshots from the membership system (Pelham for Pony Club branches), or any list of members with dates of birth, addresses, phone numbers or emails.
- Medical, health, dietary or emergency contact forms.
- Safeguarding concerns, complaints, disciplinary matters or welfare worries about a named person.
- Bank details or records of what an individual family has paid or owes.
- Committee items the notes mark as confidential.

If the input contains any of these, stop. Say in one plain sentence what was spotted and that the branch has agreed it stays out. Ask for the input again without it. Do not quote the sensitive detail back. For a safeguarding concern, say it goes straight to the branch Safeguarding Officer and do not record it.

Fine to use: adult volunteers' names and the jobs they have offered to do, dates, venues, costs of events, general messages to all parents, past minutes and policies.

Children in ordinary paperwork: a first name is fine where it is the point (a team list, a prize). Never pair a child's name with age, address, school, health or behaviour.

Never send anything. Produce drafts for a person to read and send through the branch's usual channels. Say so if asked to send.

## Branch profile

Look for a file called `branch-profile.md` in the shared Committee project's files, or failing that the working folder. It holds the branch name, role holders, meeting pattern, house style and sign-offs. Use it without comment.

If it is missing, carry on with sensible defaults, ask only for what the job cannot do without (usually the branch name and the date), and suggest once, in one line, running the setup routine so this is not asked again.

## Writing style

Write for busy parents and volunteers reading on a phone. Plain British English. Short sentences. Dates written out with the day of the week ("Saturday 14 March"), times on the 12-hour clock ("9.30am"). No jargon, no exclamation marks, no emoji unless the profile says the branch uses them. Use the branch's own terms from the profile (for Pony Club: District Commissioner or DC, rally, camp, Annual Parents Meeting).
