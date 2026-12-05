# How do you know a request was saved?

Lesson `1c-enterprise.a2.topic-3` · 1C:Enterprise · Infobases and objects

A training service desk has received a request for a diagnostic visit. The dispatcher can see the customer's name and the duration in the open form. An hour later, a colleague will have to retrieve that request from the list. What would convince you that they will find the same request and see the same details?

You will create a service and a request, save the request, and verify the saved record by reopening it. You need an installed 1C:Enterprise client, your own training infobase with the service desk application, and the saved customer `Учебный Восток — сервис` from the previous lesson. All records in this exercise are fictional.

## A customer gets a card. Each request gets a document.

The service desk will still need the customer's card next week, when the same person might call again. A request records a particular event, so one customer can have multiple requests. The Customer field links a document to an existing customer record. The Service field links to a record in the service catalog. If two labels look similar, open the candidate record and verify its identifying details before selecting it.

In the worked example, the saved customer `Учебный Север` requests `Учебная диагностика` for 30 minutes. The diagnostic service has already been saved at the training rate of 600. The rate is an attribute of the service, so there is no charge to calculate in this exercise. The dispatcher selects records from both catalogs, sets the status to `Новая`, and enters `Учебный пример` as the comment. Compare what you see in the filled form with what you can retrieve after closing and reopening the request. The filled form shows what you intend to save. Reopening the request shows which details are available for that document number.

| State | Action | What you can verify |
| --- | --- | --- |
| The new form is filled | Read the selected customer, service, duration, and status | The open form contains the intended values |
| The write succeeds | Record the actual document number and date | You have something to search for |
| The document is closed and reopened from the list | Find the number in your own training infobase and read the date and fields | You have retrieved the saved state |
| A separate new form fails to save | Read the message, close that form without saving, and check the list | The valid request remains available and no extra request was saved |

Posting is disabled in this training configuration. Saving stores the document. In configurations that support posting, posting a document can update accounting data according to that configuration's rules. The status `Новая` describes where the request is in the service desk workflow. It gives you no evidence of register movements or payment.

## Work out where the problem occurred

If you can reopen the document but the customer differs from your prediction, inspect the catalog record linked by the Customer field. If you cannot find the row at all, check which training infobase is open and whether the list has a date range or a filter. Then check whether the write succeeded and whether you copied the number correctly. Each problem calls for a different action. Creating another request may produce a duplicate if the first record was saved and merely hidden from view.

Use a separate new form for the rejection test. Leave Customer empty while supplying the other required fields. The message helps you identify the rule that fired. Comparing the list before and after the attempt tells you whether a new document was saved. If the application accepts the request, record what actually happened, including the document number and the conditions. Flag the difference in your report.

## Check your understanding

1. You clicked Write and the form stayed open. Which two actions would give you evidence that someone else could repeat?
2. The customer already has a repair request. How should you record a new setup request and retain the first event?
3. A new request with no customer was rejected. What do you check in the list to verify the result of that negative test?

<details>
<summary>Recall how to check</summary>

Distinguish the fields you just typed, the fields retrieved from a reopened document, and the number of saved requests. Use the number and date observed in your own infobase.

</details>

<details>
<summary>Compare after answering</summary>

1. Record the observed number and date. Close the document, reopen that same record from the list, and compare the fields.
2. Create a separate request and select the existing customer. The first event remains in its own document.
3. Reopen the valid request and verify its details. Compare the same set of records before and after the rejected write to check that the new form added no row.

</details>

## Practice in your training infobase

1. In Services, create `Учебная настройка` with `ТарифЗаЧас` set to 900. Choose Write and close, then reopen the service and confirm its name and rate. If you already saved this service in your training infobase, find it and verify those details before selecting it.
2. In Requests, choose Create. Select `Учебный Восток — сервис` and `Учебная настройка` from the catalogs. Enter 20 in `ДлительностьМинут`, choose `Новая` as the status, and add `Мой первый заказ` as the comment. Save the request.
3. Record your document number and date. Close the request, find it in the list, reopen it, and verify the customer, service, duration, status, and comment. Keep your observations in the self-report.
4. In a separate new form, fill the same required fields but leave Customer empty. Try to save and record the actual message. If it is rejected, close the form without saving. Check that the valid request is still available and no new row has been added to the same set of saved requests.

<details>
<summary>Hint 1 · choose what to search for</summary>

Write down the document number and date before closing it. They help you recognize your request even when the list contains similar rows.

</details>

<details>
<summary>Hint 2 · compare the list after the rejection</summary>

Compare the same set of requests. If you changed the date range or the filter, restore your initial conditions before you compare the old document number and the number of matching rows.

</details>

Your report needs two observations: the number and details you read back, followed by the rejection message and the result of your list check. Mark any step you skipped. Carry out the exercise in the installed 1C client. Nexus can store your report of what you observed.

For a transfer exercise, plan a second request for the same customer, this time for 55 minutes. Before you begin, decide which references can be the same, what will show that two events are now recorded, and how you will verify that the first request still has its original details. Carry out that experiment separately in your training infobase.

[1C:Enterprise. Documents, posting, and document forms](https://1c-dn.com/1c_enterprise/documents/)
