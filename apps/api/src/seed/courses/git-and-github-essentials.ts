import type { SeedCourse } from '../types.js';

/**
 * Meridian's first paid course (₹199). Written for Meridian; its one video is a Creative
 * Commons (CC BY) video, which may be used in a paid course as long as the creator is credited.
 */
export const gitAndGithubEssentials: SeedCourse = {
  slug: 'git-and-github-essentials',
  title: 'Git and GitHub Essentials',
  subtitle:
    'Save every version of your work, undo mistakes calmly, and collaborate on GitHub like a professional.',
  category: 'web-development',
  level: 'beginner',
  priceCents: 19_900,
  tags: ['git', 'github', 'version control', 'collaboration', 'developer tools'],
  description: `Every professional software team uses **Git** to track changes and **GitHub** to work together. It is usually the first tool a new developer is asked about, and the one beginners find most confusing.

This course explains Git the way it actually works, one idea at a time: what a commit really is, why there is a "staging area", what a branch is (it's smaller than you think), and how GitHub fits around it all. Every command comes with the reason it exists, so you can work out what to do in new situations instead of memorising recipes.

Short quizzes check your understanding as you go, and a full hands-on walkthrough video shows everything in action. By the end you will be able to put your own project on GitHub, work on features in branches, and propose changes through pull requests.`,
  outcomes: [
    'Explain what version control is and why every team uses it',
    'Record your work as clear commits, and read a project’s history',
    'Use the staging area to choose exactly what goes into each commit',
    'Work on features safely in branches, and merge them back',
    'Put a project on GitHub, and keep your computer and GitHub in sync',
    'Propose and review changes with pull requests',
  ],
  requirements: [
    'A computer (Windows, macOS or Linux) where you can install software',
    'Basic comfort with files and folders. No programming experience needed',
  ],
  audience: [
    'Beginners learning to code who keep hearing about Git',
    'Students preparing for internships and developer interviews',
    'Designers, writers and analysts who work alongside developers',
  ],
  sections: [
    {
      title: 'Why version control',
      lessons: [
        {
          title: 'The problem Git solves',
          type: 'article',
          isPreview: true,
          body: `## Final_v2_REALLY_final.docx

Most people have saved files like *report_final.docx*, *report_final_v2.docx* and *report_final_v2_fixed.docx*. It's a homemade way to keep old versions, and it breaks down quickly:

- You can't tell **what changed** between two versions, or **why**.
- Two people editing the same file overwrite each other's work.
- Going back to "the version from last Tuesday that worked" means guessing.

Software has the same problem, multiplied: a project has hundreds of files, and a team changes them every day.

## Version control

A **version control system** keeps the full history of a project for you. Every time you reach a good point, you save a snapshot with a short message saying what you did. Later you can:

- see exactly which lines changed, when, by whom, and why;
- go back to any earlier snapshot;
- work on several ideas at once without them getting in each other's way;
- combine work from many people safely.

**Git** is the version control system almost everyone uses today. It was created in 2005 by Linus Torvalds to manage the Linux kernel, one of the largest software projects in the world.

## Git is not GitHub

This is the most common confusion, so let's clear it up now:

| | Git | GitHub |
|---|---|---|
| What it is | A program on your computer | A website (a service) |
| What it does | Records your project's history | Stores Git projects online, and adds tools for teams |
| Works offline? | Yes | No |

You can use Git without GitHub, and there are other sites like GitHub (GitLab, Bitbucket). But Git plus GitHub is the most common combination, and it's what this course teaches.

## What you'll be able to do

By the end of this course you'll record your work as a clear history, try ideas safely in branches, publish a project on GitHub, and propose changes the way professional teams do: with pull requests.`,
        },
        {
          title: 'Repositories, commits and history',
          type: 'article',
          body: `## The repository

A **repository** ("repo") is a project folder that Git is tracking. You create one with:

\`\`\`
git init
\`\`\`

This adds a hidden folder called \`.git\` inside your project. That folder *is* the repository: it holds every snapshot and all the history. Your normal files stay exactly where they are.

## Commits: snapshots with a message

A **commit** is a snapshot of your whole project at one moment, plus:

- a **message** explaining what changed and why;
- the **author** and the **date**;
- a link to the **previous commit** (its "parent").

Because each commit points to the one before it, the commits form a chain: your project's history.

Every commit gets a unique ID, a long code like \`a1b2c3d4…\`, usually shortened to its first seven characters. You use it to refer to that exact snapshot.

## Reading the history

\`\`\`
git log --oneline
\`\`\`

shows one line per commit, newest first:

\`\`\`
81c8a41 Send email through the web API
7ac8225 Add quality checks
2aae1bb Add certificates
\`\`\`

## Writing good commit messages

A history is only useful if you can read it later. Good messages:

- start with a short summary, in the imperative: *"Add login page"*, not *"Added stuff"*;
- say **why** when it isn't obvious: *"Retry failed uploads, since mobile networks drop often"*;
- describe one logical change. If you need the word "and" twice, it's probably two commits.

## Check what's going on

The command you'll use most is:

\`\`\`
git status
\`\`\`

It tells you which files changed since the last commit, and what will go into the next one. When in doubt, run \`git status\`.`,
        },
      ],
    },
    {
      title: 'Everyday Git',
      lessons: [
        {
          title: 'The staging area: choosing what to commit',
          type: 'article',
          body: `## Three places your work can be

Git thinks about your files in three places:

1. **The working folder**: the files you see and edit.
2. **The staging area**: a list of changes you've chosen for the *next* commit.
3. **The repository**: the commits already saved in history.

The everyday loop moves changes from 1 to 2 to 3:

\`\`\`
git add index.html        # put this file's changes in the staging area
git commit -m "Add the home page heading"   # save the staged changes as a commit
\`\`\`

## Why have a staging area at all?

Because real work is messy. In one afternoon you might fix a bug, rename a variable, and start a new feature. The staging area lets you split that into separate, clear commits:

\`\`\`
git add login.js
git commit -m "Fix: show an error when the password is wrong"

git add styles.css
git commit -m "Increase button contrast"
\`\`\`

Each commit then tells one story, which makes the history easy to read and any single change easy to undo.

## Seeing changes

- \`git diff\` shows changes you **haven't** staged yet.
- \`git diff --staged\` shows what **will** go into the next commit.

Reading the diff before committing is a professional habit: it catches debugging code and secrets before they enter history.

## Files Git should ignore

Some files should never be committed: passwords and keys (\`.env\`), downloaded libraries (\`node_modules\`), and build output. List them in a file named \`.gitignore\`:

\`\`\`
.env
node_modules/
dist/
\`\`\`

Git will then act as if they don't exist. **Once a secret is committed, it stays in history**, even if you delete the file later, so set up \`.gitignore\` first.`,
        },
        {
          title: 'Branches: trying ideas safely',
          type: 'article',
          body: `## What a branch really is

A **branch** is just a movable label that points to a commit. That's all. The default branch is usually called \`main\`.

When you commit on a branch, Git creates the new commit and moves that branch's label forward to it. Other branches don't move.

## Why branches matter

Suppose your project works, and you want to build a new feature that will take a few days. If you work directly on \`main\`, the project is half-broken until you finish.

Instead, create a branch:

\`\`\`
git switch -c add-search      # create the branch and move onto it
\`\`\`

Now commit as much as you like. \`main\` stays exactly as it was, working, and you can switch back any time:

\`\`\`
git switch main
\`\`\`

Your files change to match whichever branch you're on.

## Merging

When the feature is ready, bring it into \`main\`:

\`\`\`
git switch main
git merge add-search
\`\`\`

Git combines the two lines of work. If they changed different parts of the files, this happens automatically.

## Merge conflicts (and why they're not scary)

If both branches changed the *same lines*, Git can't guess which version you want, so it stops and marks the spot in the file:

\`\`\`
<<<<<<< HEAD
<h1>Welcome</h1>
=======
<h1>Hello there</h1>
>>>>>>> add-search
\`\`\`

The top part is what's on your current branch; the bottom part is what's coming in. Edit the file to what it should be, delete the markers, then:

\`\`\`
git add index.html
git commit
\`\`\`

A conflict isn't an error. It's Git asking a question only a human can answer.

## Undoing calmly

- Unstage a file (keep your edits): \`git restore --staged file\`
- Throw away edits to a file since the last commit: \`git restore file\` (this can't be undone)
- Undo a commit that's already shared, safely: \`git revert <commit-id>\`. This adds a *new* commit that reverses the old one, so history is never rewritten under your teammates.`,
        },
        {
          title: 'Check your understanding: everyday Git',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'What is the difference between Git and GitHub?',
                options: [
                  'They are two names for the same thing',
                  'Git records history on your computer; GitHub is a website that hosts Git repositories',
                  'GitHub is the offline version of Git',
                  'Git is only for teams; GitHub is for individuals',
                ],
                correct: [1],
                explanation:
                  'Git is the version control program and works offline. GitHub is an online service built around Git that stores repositories and adds collaboration tools.',
              },
              {
                prompt: 'What is the staging area for?',
                options: [
                  'Backing up your files to the cloud',
                  'Choosing exactly which changes go into the next commit',
                  'Storing deleted files',
                  'Running your tests',
                ],
                correct: [1],
                explanation:
                  'You add changes to the staging area with git add, and git commit saves only what is staged. That lets you split messy work into clear, separate commits.',
              },
              {
                prompt: 'What is a branch in Git?',
                options: [
                  'A full copy of every file in the project',
                  'A separate repository on GitHub',
                  'A movable label that points to a commit',
                  'A backup of the .git folder',
                ],
                correct: [2],
                explanation:
                  'A branch is only a pointer. Committing on a branch moves that pointer forward, which is why creating branches is instant and cheap.',
              },
              {
                prompt:
                  'You committed a password by mistake, then deleted the file in the next commit. Is the password safe?',
                options: [
                  'Yes, deleting the file removes it',
                  'No, it is still in the history and can be read from the earlier commit',
                  'Yes, Git encrypts passwords automatically',
                  'Only if the repository is private',
                ],
                correct: [1],
                explanation:
                  'History keeps every snapshot. Treat a committed secret as leaked: change it (for example, create a new key), and use .gitignore so it cannot happen again.',
              },
              {
                prompt: 'Which statements about merge conflicts are true?',
                kind: 'multiple',
                options: [
                  'They happen when two branches changed the same lines',
                  'They mean your repository is broken',
                  'You resolve them by editing the file, then adding and committing it',
                  'They can only be fixed on GitHub',
                ],
                correct: [0, 2],
                explanation:
                  'A conflict is Git asking you to choose between two edits to the same lines. Edit the file to the right result, remove the markers, then git add and git commit.',
              },
            ],
          },
        },
      ],
    },
    {
      title: 'Working with GitHub',
      lessons: [
        {
          title: 'Remotes: push, pull and clone',
          type: 'article',
          body: `## A remote is another copy of the repository

When you put a project on GitHub, GitHub holds a full copy of your repository. Git calls that copy a **remote**, and the usual name for it is \`origin\`.

## Publishing a project

1. On GitHub, create a new, empty repository.
2. Connect your local repository to it, then send your commits:

\`\`\`
git remote add origin https://github.com/your-name/your-project.git
git push -u origin main
\`\`\`

\`push\` sends commits **from your computer to GitHub**. The \`-u\` remembers the connection, so next time a plain \`git push\` is enough.

## Getting changes

\`pull\` does the opposite: it brings commits **from GitHub to your computer** and merges them into your branch.

\`\`\`
git pull
\`\`\`

Pull before you start work each day, so you build on the latest version.

## Starting from an existing project

To copy a repository from GitHub onto your computer, with its full history:

\`\`\`
git clone https://github.com/someone/project.git
\`\`\`

## Public or private?

A **public** repository can be seen by anyone, which is great for a portfolio. A **private** one is visible only to people you invite. Either way, **never commit passwords or API keys**: keep them in an ignored \`.env\` file, and give them to your hosting service through its settings instead.`,
        },
        {
          title: 'Pull requests: proposing changes',
          type: 'article',
          body: `## The professional workflow

On a team, nobody pushes straight to \`main\`. Instead:

1. Create a branch for your change: \`git switch -c fix-login-error\`
2. Commit your work on it.
3. Push the branch: \`git push -u origin fix-login-error\`
4. On GitHub, open a **pull request** (PR).

## What a pull request is

A pull request says: *"I'd like to merge these commits from my branch into main. Please take a look."* GitHub shows:

- every changed line, so teammates can **review** the code and comment on specific lines;
- the results of **automatic checks** (tests, code style) that run on every push;
- a discussion where the author and reviewers agree on changes.

When everyone is happy, someone presses **Merge**, and the branch joins \`main\`.

## Why teams work this way

- **Quality**: a second pair of eyes catches bugs and unclear code.
- **Learning**: reviews spread knowledge through the team.
- **Safety**: \`main\` stays working, because every change is checked before it arrives.
- **History**: the PR records *why* a change was made, long after everyone forgets.

## Writing a good pull request

- A clear title: *"Show an error message when the password is wrong"*.
- A description: what changed, why, and how to check it.
- Keep it small. A 50-line PR gets a careful review; a 2,000-line PR gets a quick "looks fine".

## Contributing to someone else's project

For projects you can't push to, you first **fork** the repository: GitHub makes your own copy under your account. You push your branch to your fork, then open a pull request back to the original project. This is how open-source contribution works.`,
        },
        {
          title: 'Watch: Git and GitHub, hands-on',
          type: 'video',
          youtube: {
            videoId: 'lLoJHifWTRw',
            title: 'Learn Git and GitHub in 1 Hour!',
            channel: 'Alex The Analyst',
            channelUrl: 'https://www.youtube.com/@AlexTheAnalyst',
            license: 'cc-by',
            durationSec: 3445,
          },
        },
        {
          title: 'Final quiz: working with GitHub',
          type: 'quiz',
          quiz: {
            questions: [
              {
                prompt: 'What does git push do?',
                options: [
                  'Downloads new commits from GitHub',
                  'Sends your local commits to the remote repository',
                  'Creates a new branch',
                  'Deletes the remote repository',
                ],
                correct: [1],
                explanation:
                  'push sends commits from your computer to the remote (usually GitHub). pull does the opposite.',
              },
              {
                prompt: 'Why do teams use pull requests instead of pushing straight to main?',
                kind: 'multiple',
                options: [
                  'So changes are reviewed before they reach main',
                  'So automatic checks can run on the change',
                  'Because Git does not allow pushing to main',
                  'To keep a record of why each change was made',
                ],
                correct: [0, 1, 3],
                explanation:
                  'Git allows pushing to main, but teams choose pull requests for review, automatic checks and a lasting record of the discussion.',
              },
              {
                prompt:
                  'You want to contribute to an open-source project you can’t push to. What do you do first?',
                options: [
                  'Ask for the owner’s password',
                  'Fork the repository to your own account',
                  'Email the files to the owner',
                  'Clone it and push to main',
                ],
                correct: [1],
                explanation:
                  'A fork is your own copy on GitHub. You push your branch there, then open a pull request to the original project.',
              },
              {
                prompt: 'What is the safest way to undo a commit that teammates already have?',
                options: [
                  'Delete the .git folder',
                  'git revert, which adds a new commit reversing the old one',
                  'Edit the history and force-push',
                  'Rename the branch',
                ],
                correct: [1],
                explanation:
                  'revert adds a new commit instead of rewriting shared history, so nobody else’s copy breaks.',
              },
            ],
          },
        },
      ],
    },
  ],
};
