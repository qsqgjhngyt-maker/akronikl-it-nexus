# Where does the loop go after a skip?

Lesson `python.for-loop` · Python · Algorithms and program control

A workshop has seven numbered slots to inspect. Slot 2 is being repaired, so the inspector passes it by. A stop signal appears at slot 5 and ends the inspection. Suppose you receive only the numbers of the slots that were actually checked. What will the report show?

Write down a prediction. By the end you will be able to account for each number, set the bounds of a range, and design a test that tells a skipped slot from an inspection that has ended. You will need to be comfortable with a simple `if` and able to track a variable through a loop.

## The route and what happens along it

`range(1, 8)` describes the integers 1 through 7. The upper endpoint, 8, is excluded. Every time `for` takes another value it assigns that value to `slot`. The loop body then decides what to do with it. Once the values run out, the loop finishes.

```python
for slot in range(1, 8):
    if slot == 2:
        continue
    if slot == 5:
        break
    print(slot)
```

Trace the code on paper first. For slots 1, 2, 3, 4, and 5, decide whether execution reaches `print` and whether the loop asks for another number.

<details>
<summary>Compare with your prediction</summary>

| Number received | What happens | Next number |
| --- | --- | --- |
| 1 | Both tests are false. The program prints 1. | 2 |
| 2 | The first test is true. `continue` skips the rest of this pass. | 3 |
| 3 and 4 | Both tests are false. The program prints each number. | 4, then 5 |
| 5 | The second test is true. `break` ends the loop. | The loop makes no further request. |

The output is `1`, `3`, and `4`, each on its own line. At slot 2 the inspection carried on without printing. Slots 6 and 7 were never requested. If you put `print(slot)` above the two tests, 2 and 5 appear as well. Once execution prints a line, a later control statement cannot take it back.

</details>

## Bounds, steps, and nested loops

To visit 1 through `n` inclusive, use `range(1, n + 1)`. Try `n = 1` to expose an off-by-one mistake. `range(1, 1)` is empty, whereas `range(1, 2)` gives one value, 1. If `n = 0`, the correct range is empty and the loop body never runs.

A step changes which values the range offers. `range(1, 6, 2)` gives 1, 3, and 5. Going backwards, `range(5, 0, -2)` gives 5, 3, and 1: with a negative step the values keep coming while they are greater than the endpoint. A zero step raises `ValueError`.

In nested loops, `continue` and `break` apply to the innermost loop containing the statement. If the outer loop goes through shelves and the inner loop checks the slots on one shelf, a `break` in the inner loop ends that shelf's inspection. The outer loop still moves on to the next shelf. A stop for the whole inspection must be passed back to the outer loop explicitly.

## Check your understanding

1. Suppose you replace `break` with `continue` and leave printing at the bottom. Which values will `slot` receive and which will appear in the output?
2. What is the smallest input in the assignment below that exposes `range(1, n)`? Choose the closed slot so that the last slot stays open.
3. A zero reading should be skipped and a negative reading should stop the pass. For `[2, 0, 4, -1, 7]`, give the sum and the number of accepted readings. Which readings let you tell the two controls apart?

<details>
<summary>Recall the theory</summary>

List the candidates before entering the loop. At each pass, ask what remains to be executed in the current body and whether the loop will ask its source for another value.

</details>

<details>
<summary>Compare after answering</summary>

1. `slot` receives all the values from 1 to 7. The program prints 1, 3, 4, 6, and 7.
2. With `n = 1` and closed slot `0`, the correct output is a line containing `1`. The mistaken range is empty.
3. The sum is 6 and two readings are accepted. The 4 comes after the skipped zero. The 7 comes after the stop signal and is never accepted.

</details>

## Practice in Code Studio

For “Visit open slots”, read two integers, one per line. The first is `n`, from 0 to 100. The second is the closed slot, from 0 through `n`. A closed-slot value of 0 means that every slot is open. Print the open numbers in ascending order, one per line. If none are open, the output is empty.

Start from the existing `main.py` starter. Before running the code, predict the outputs for `(4, 2)`, `(1, 1)`, and `(2, 0)`. Add a boundary case of your own.

<details>
<summary>Check the expected output after predicting</summary>

| Input on separate lines | What to check in the output |
| --- | --- |
| 4, 2 | `1`, `3`, `4` |
| 1, 1 | Empty output |
| 2, 0 | `1`, `2` |
| 0, 0 | Empty output |

</details>

<details>
<summary>Hint 1 · choose the range</summary>

Imagine all slots are open. Write down the numbers the loop should visit when `n = 1`.

</details>

<details>
<summary>Hint 2 · put the check where it matters</summary>

Compare the current number with the closed one before printing. There can still be open slots after it.

</details>

Keep your source, actual output, and an explanation of your own test. Move on to the original tasks about a sum before a stop signal, odd slot numbers, and the readings report. For that report, design a case where a reading after zero is still counted and another reading after a negative signal can no longer affect the result. In the lab, a negative reading is skipped and the loop keeps going. Predict the difference when both tasks receive the same five readings.

[Python 3.12 documentation. Loops, ranges and control statements](https://docs.python.org/3.12/tutorial/controlflow.html#for-statements)
