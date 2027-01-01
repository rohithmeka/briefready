# User tests: six people, 1 January 2027

Rohith ran these tests in the evening, in person or by chat. The testers are people he knows. All six have built websites for projects, without pay. Two of them are working (persons 5 and 6) and four are students who do projects every semester. The plan was five freelancers, but there was no time to find them. Nobody is named here.

**The task.** Each person first read one message, without the tool: *"Hi! We need a modern website for our bakery, ASAP. Home, menu and contact pages. People should be able to order cakes. Maybe a blog later. I'll send the photos."* They wrote the questions they would ask before giving a price. Then they used the live site and said what they thought.

## What each person asked without the tool

BriefReady finds eleven open decisions in this message. The table counts how many of them each person's own list touched. The counting was done afterwards, by reading the lists, so it is a judgement.

| | Their own questions, shortened | Of the 11 open decisions | Of the 5 that BriefReady asks first |
|---|---|---|---|
| Person 1 | Best-selling dishes, weekend specials, festival discounts, branches, how to get in touch | 0 | 0 |
| Person 2 | Flavours, weight, price, delivery date and time, name | 0 | 0 |
| Person 3 | Worst-selling dishes, weekday specials, normal-day discounts | 0 | 0 |
| Person 4 | Domain, hosting and branding; who updates the site; budget; the shop's billing system | 4: domain and hosting, look, care, budget | 0 |
| Person 5 | How orders work, deadline, price; content, design, server; example sites | 6: ordering, deadline, budget, content, look, hosting | 3: ordering, deadline, content |
| Person 6 | Who changes the prices; Zomato, Swiggy or own orders; online payment or a UPI code; WhatsApp orders | 2: ordering, care | 1: ordering |

- Nobody asked what "finished" means, whether these three pages are all of them, or how many rounds of changes are included.
- People asked good things that BriefReady does not ask: flavours and weights, billing system, branches, offers. Most of these are content or details for later. What a customer must choose when ordering is a real gap, and it is not built yet.

## What they said after using it

| | What they said | Our reading |
|---|---|---|
| Person 1 | The questions are good and nothing is missed. There might be two rounds of questions, and more about the website's main points and photos. | Likes it. Wants two rounds |
| Person 2 | In Telugu: almost everything is covered, the questions are good, but the page is clumsy and the text spacing is not good. Only the UI. | Likes the questions, not the layout |
| Person 3 | "nothing everything is good" | No problem named |
| Person 4 | Plain language is good. But 11 questions at once feel like homework. Merge some, and keep rounds of changes and care for the quote. | Too many at once |
| Person 5 | "Website good to go". Would make small edits and then send the questions. | Would use it, with edits |
| Person 6 | It is OK, and needs some fine tuning. | Lukewarm |

Person 1 waited 16 seconds for the AI review, and used the site for about 4 minutes. Times were not taken for the others.

## What was changed the same night

| What they said | What was done |
|---|---|
| Clumsy, bad spacing (2) | More space everywhere. The box around every question on the review page is gone, and text that said the same thing three times is cut. On a phone, the answer box and its button share one line |
| 11 at once (4), two rounds (1) | Two messages. The five questions that change the work most go first. The smaller ones have their own "Copy the second message" button, for after the reply |
| Zomato, Swiggy (6) | The ordering question now names a delivery app as a possible answer |
| Who changes the prices (6), who updates the site (4) | "Do you need updates and care?" became "Who will change things like text, photos and prices: you, or me?" If the client does it, an edit page joins the checklist, because it is extra work |
| 16 seconds of waiting (1) | The page now says that a review can take up to half a minute |

**Also:** Person 6 sent back a changed copy of the code with suggestions. Three small ones are now in the product, written again: a limit on AI reviews per minute, a preview when the link is shared, and a stricter file check in the local server. His colours and moving effects were not used, because the page draws itself again after each click, so the effect would replay every time.

**Not followed:** Person 4 would leave rounds of changes and care for the quote. They stay, in the second message, because a price depends on them. They can be marked "Not needed" with the client's OK.

## What this does not show

- Six people who know the developer. None of them told us that they do paid work for clients, so this is not a test with freelancers.
- The test sheet planned a second message for the part with the tool. At least one person used the same bakery message again, so better questions may partly come from seeing it twice.
- Everyone saw their own list first and the tool's list second. That makes agreeing easy.
- Most testers were not asked what they would reorder, or whether they would send the questions.
- The new version has not been tested with people. Automatic checks show that it works, not that it feels better.

<details><summary>The sheet used to run a test</summary>

1. **Without the tool.** Show only the bakery message. Ask: "Before quoting, which five things would you ask the client, most important first?"
2. **With the tool.** Give the live link and a new message: *"Need a nice website for my dance school, quickly. Parents should be able to book classes. Maybe a gallery. My brother will send some photos."* Time it from paste to copy.
3. Ask: "Is this the order you would ask in? What would you move?"
4. Ask: "Would you send these questions as they are, with small edits, or not at all?"
5. Ask: "What confused you?" and "Did anything look wrong?" Do you build things for clients?

Do not explain anything. Write down what they say, even when it is bad.
</details>
