# What does `std::move` actually move?

Lesson `cpp.lifetime-ownership` · C++20 · Structured programming

A program logs `create 4` and later `destroy 5`. Somewhere between those messages, it handed ownership from `owner` to `next`. There is only one creation message. How can we tell that the new owner holds the very same object and that destruction has yet to happen?

You will need blocks, functions, structure members, and the idea of an address. By the end you will be able to read an ownership transfer in a trace and identify the point at which a borrowed pointer can no longer be used to access the object.

## Start with an experiment

Predict the log. Follow the `Trace` object separately from the two variables of type `std::unique_ptr<Trace>`.

```cpp
#include <iostream>
#include <memory>
#include <utility>

struct Trace {
    int value;

    explicit Trace(int n) : value(n) {
        std::cout << "create " << value << '\n';
    }

    ~Trace() {
        std::cout << "destroy " << value << '\n';
    }
};

int main() {
    auto owner = std::make_unique<Trace>(4);
    const Trace* observer = owner.get();
    auto next = std::move(owner);

    std::cout << "same " << (observer == next.get()) << '\n';
    std::cout << "empty " << (!owner) << '\n';
    ++next->value;
    next.reset();
    std::cout << "done\n";
}
```

`Trace(int n) : value(n)` initializes the member before the constructor body runs. The `explicit` keyword allows direct construction from a number and prevents an implicit conversion from a number to `Trace`. The destructor `~Trace()` reports the last value of the member.

After `make_unique`, the owner holds a pointer to a newly created object. A call to `get()` gives us a pointer to observe the object while the owner retains responsibility for destruction. The expression `std::move(owner)` allows the move constructor of `unique_ptr` to be selected. The call to `std::move` by itself causes no destruction. Constructing `next` gives it the old pointer value and leaves `owner` empty. That is why comparison with `observer` before `reset` produces 1.

| Point in the program | `owner` | `next` | `Trace` object |
| --- | --- | --- | --- |
| After creation | Owns it | Not created yet | Alive, value 4 |
| After the move | Empty | Owns the same object | Alive, value 4 |
| After increment | Empty | Owns it | Alive, value 5 |
| After `next.reset()` | Empty | Empty | Destroyed |

<details>
<summary>Compare with the trace</summary>

```text
create 4
same 1
empty 1
destroy 5
done
```

The trace places `destroy 5` before `done`, so we know destruction happened during `reset`. The variable `observer` is still in scope. Its name remains valid until the end of the function, but the object's lifetime has ended and we must no longer dereference the pointer.

</details>

## Who releases the resource?

In other routines, an owner might leave a block when the block ends or through an early `return`. On normal exit, its local objects are destroyed. The destructor of a nonempty `unique_ptr` disposes of the resource through its deleter. By tying the resource to an object's lifetime, the program handles release at scope exit without a manual cleanup call in every branch. This is an example of RAII (Resource Acquisition Is Initialization).

You can see the order of destruction in a log. If the outer block creates `Trace first{1}` and a nested block creates `Trace second{2}`, then `destroy 2` appears when the nested block closes. `destroy 1` appears when the outer scope exits. In our experiment an explicit `reset` made destruction observable before the closing brace.

Two mistakes show up in different ways. Writing `auto next = owner;` tries to copy a `unique_ptr` and the compiler rejects it. Reading `observer->value` after destruction might compile, but dereferencing the dangling pointer here has undefined behavior. Use the log to verify destruction. An empty moved-from state is guaranteed for `unique_ptr`. Other types can have different guarantees.

## Check your understanding

1. If you remove `next.reset()`, does `destroy 5` come before or after `done`? What triggers destruction now?
2. Suppose the last expression before leaving a block is only `(void)std::move(owner);`. Who owns the resource at the point the block is left?
3. What observation lets you tell an ownership transfer from creation of a second object? Propose two lines to add to the log.

<details>
<summary>Recall the theory</summary>

Mark the operation on a pointer, the change to a field, and the call to a destructor as separate events. Find the owner just before execution leaves the block.

</details>

<details>
<summary>Compare after answering</summary>

1. `destroy 5` comes after `done` when the local `next` is destroyed.
2. `owner` remains the owner. Casting the result to `void` calls no move constructor.
3. While the object is alive, print whether the old and new addresses are equal and whether the old owner is empty. Together with a single `create` event, those observations check the transfer shown in the table.

</details>

## Practice in Code Studio

Open the original `main.cpp` starter. The program accepts one integer `N` from 0 to 1000. Validate the input, create an object with `make_unique`, transfer ownership, increase `value` by one, and release the object. For input `4`, produce the lines `create 4`, `moved 1 1`, `value 5`, and `destroy 5`. Invalid input, out-of-range values, and extra tokens should produce only `invalid`. Whitespace after the number is allowed.

Before running, predict the outputs for 0, 1000, `-1`, and `4 x`. For that last input, identify the check where execution has to stop so that no `create` line appears.

<details>
<summary>Hint 1 · plan the log</summary>

Label each line with the operation that produces it. The `moved` line should appear while the object is alive. On the left, report whether the source is empty. On the right, report whether the destination owns an object.

</details>

<details>
<summary>Hint 2 · check the boundary</summary>

Check that the input ends before creating the object. `4` and `4 x` must diverge before `make_unique`. Compare addresses only before release.

</details>

For a transfer exercise, use a separate copy and add a second independent object in a nested block. Predict the order of the two `destroy` messages, verify it, and explain what changes if you return from that block. For the main lab, save your source, actual output, exit status, and two tests of your own. The two owners in the transfer exercise manage two different objects.

[C++ working draft. unique_ptr move construction](https://eel.is/c++draft/unique.ptr.single.ctor) · [C++ working draft. Object lifetime](https://eel.is/c++draft/basic.life)
