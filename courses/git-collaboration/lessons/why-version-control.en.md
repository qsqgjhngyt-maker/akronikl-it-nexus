# Why developers use version control

**Outcome.** Explain what Git records and plan two commits containing a single agreed change.

A workshop keeps two rules in `rules.txt`. The line `mode=manual` sets the request mode, and `limit=3` sets the queue limit. Today the dispatcher changes the mode. Tomorrow a colleague wants to know what limit applied before the change and whether it still applies. Folders named “final,” “final 2,” and “really final” may hold different versions of the same file. To answer the question, you still have to work out which version the workshop agreed to and why the mode changed.

By the end of this lesson, you can explain what Git records, identify the question to ask of a previous snapshot, and decide what to capture next. Start with the text of the workshop example. The next lesson covers installation and the first commands.

## One snapshot for a related change

Here are two decisions about the same training rules.

| Decision | `rules.txt` | What someone can recover from history |
| --- | --- | --- |
| Record the initial mode | `mode=manual`, `limit=3` | The rule in force for the first run |
| Start reviewing incoming requests | `mode=review`, `limit=3` | The workflow changed and the limit stayed at three |

A **commit** ties a snapshot of tracked files to its parent commit identifiers, author details, and a message about the change. The first commit has no parent. In our straight-line example the next commit has one. Git can compare the two snapshots and show which lines differ. A commit gives you a version to test. A test run provides evidence about that version's behavior.

A **repository** holds Git objects and references into the history. In an ordinary new local repository, the hidden `.git` directory contains that information. The **working directory** holds the files in your editor. You put the version you intend to commit in an area called the **index**, also known as the staging area. In the next lesson you will see what Git reports before the first commit.

Git stores objects for file contents and directory structure. If a file's content is unchanged, successive snapshots can refer to the same object. Reading an old snapshot follows the recorded structure and retrieves the content that belongs there. [Pro Git. What is Git?](https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F)

## Let the question guide the evidence

“Save changes” leaves a future reader with roughly the same puzzle as “really final.” “Switch requests to review” names the decision. Find the commit through its message, confirm the changed lines through a comparison, and test the requested behavior by running the program with relevant inputs.

Suppose the file in your editor already has `limit=4`, but the team has agreed only to start reviewing requests. You can preserve the agreed snapshot with `mode=review` and `limit=3` while keeping the proposal in your working file. Later in this module you will build that exact state and check it from PowerShell.

## Check your understanding

1. How can you tell whether a change you see in your editor is available from a commit identifier?
2. Which message would help you find a change in the request workflow? How would you prove that the change was limited to the mode?
3. What evidence would show that a run applied the limit?

<details>
<summary>Recall the three places to look</summary>

Point to the working file, the recorded snapshot, and the output of a run. Decide which one answers each question.

</details>

<details>
<summary>Compare after answering</summary>

The editor displays the working file. A commit identifier retrieves the recorded snapshot from the repository. A message that names the workflow change gives you a starting point. Compare the snapshots to check the edited line. Run the program with inputs that exercise the limit and compare what happens with what you expected.

</details>


## Practice

### Plan two snapshots

The starter file contains `mode=manual` and `limit=3`. Write an initial commit message. Plan a second commit that changes the mode. Record `limit=4` as a separate proposal. A week later a colleague asks what limit the team had agreed to when it switched to review. Which snapshot and line answer the question? [Find the starter rules](../README.md)

### Check the decision line by line

<details>
<summary>First hint</summary>

Give the second commit a message that names the workflow decision. Write both expected lines next to the message.

Compare both planned snapshots with the starter lines. The second snapshot changes the mode and keeps the same limit.

</details>

### Hand the decision to a colleague

<details>
<summary>Next hint</summary>

Start with the question “What limit applied when review began?” Name the relevant snapshot and quote the line that answers it.

</details>

<details>
<summary>Compare results after trying</summary>

The first snapshot records the initial rules. The second can be called “Record review mode.” Its limit is still three. A later version can address the proposal to increase the limit.

</details>
