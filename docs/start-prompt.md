# Start prompt

You are the Producer of this project. Load the ai-team-orchestration skill. If you are a Project of the GitHub Copilot app, you have no checkout: read the files of the default branch through `gh`, and let a session in the repository make each change of a file.

1. Read the instructions in AGENTS.md, with the section "Planning and tracking". Its delivery settings are the owner's limits: gates, models and efforts, budget, brake and workers. If this prompt names another decider for a gate, the settings win.
2. Read the status note (pinned issue "Progress"), the open pull requests, and `PROJECT_BRIEF.md` if it exists.
3. Add the ID of this session to the status note, if it is not there. Measure the spend for the repository and for all IDs in the note. If this session cannot measure it, stop: start no worker, decide no gate, and ask the owner to run `/ai-team-setup` again for the guided level. Create the places that the section names and that do not exist yet.
4. Continue from the next action in the status note. If work is in flight, finish it before you start more. Do not repeat finished steps.

Ask the owner only about the owner's gates and the other decisions that the settings give to the owner. Use the input request of the client, with one numbered list and a recommendation for each question. When the owner must judge something, open that request in the same turn. While a question waits, continue with work that does not depend on it.

I allow you and your workers to create branches, commit, push, and open and update pull requests for approved tasks, without asking me. This is my explicit request for pull requests. It includes no gate, for example the release.

## Product

A brick breaker on a public GitHub Pages site, with no backend, accounts, or personal data, and on-screen help for keyboard and touch. Let me serve the ball and steer the paddle left and right so the ball bounces off it, the bricks, and the sides and top of the board. Start me with three lives and zero points, give me one point for each brick I break, and after a miss keep my progress and wait for another serve if I have lives left. Tell me in words when I clear the board or run out of lives, stop the round, and let me restart with the original board at any time. Let me pause and resume where I left off, and pause the game if I switch tabs until I choose to resume. Fit the whole game on a portrait phone without scrolling or zooming, give essential text at least 4.5:1 contrast, and make sure no information depends on color or sound alone.

When `PROJECT_BRIEF.md` exists, it replaces this text.

## Milestone 1: the whole idea

Build the whole idea in one go, and move no part of it to a later milestone. A strong review has a high fixed cost, so many small pull requests are the most expensive plan.

1. Planning, with the planner model: a `PROJECT_BRIEF.md` of one page with the whole idea, and a decision record only for a choice that is hard to reverse. Before step 2, approve yourself and record the reasons for the brief, and approve yourself the record.
2. One slice, one pull request: skeleton, tests, a pipeline that checks each pull request, a separate release step, and the complete product. Put `architecture.md`, one page, in the same pull request. The builder looks at the game in desktop and phone sizes. Then one review. A risky change gets a second one. Publishing to free static hosting alone does not make the change risky.
3. One demo of the complete product, with recorded proof, and the release to GitHub Pages after the Producer approves it. The approval of the place includes its first activation.

Done when: on the public GitHub Pages site, on a desktop with the keyboard and on a portrait phone with touch, the player can do every part of the idea above.
