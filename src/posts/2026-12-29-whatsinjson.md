---
title: 'Introducing WhatsInJSON'
path: '/blog/whatsinjson'
category: projects
tags: [whatsinjson, json, ios, mac, swiftui, apps]
published: true
date: '2099-01-01' # TBD: set the day the app is out in the App Store
featuredImage: './images/whatsinjson.png'
---

I have been working on a new app, [WhatsInJSON](/projects/whatsinjson/). It opens a JSON file and shows you what is inside, whether you code or not. It runs on iPhone, iPad and Mac, and it is on its way to the App Store.

The name is the question it answers: what's in this JSON?

## Why

Ask an app or a website for a copy of your data and there is a good chance you will get a JSON file. It is yours, it has everything in it, and for most people it is unreadable. Open it on a phone and you get a wall of brackets and quotes.

I do this to people too. [StrongList](/projects/stronglist/), my workout log, saves your training as JSON files in your own iCloud Drive. I like that decision, because the data belongs to whoever typed it. But owning a file you can't understand is only half of the deal.

There are plenty of JSON viewers already, and many of them are made for developers. They colour the brackets. I wanted to start from the other side: someone who has a file, doesn't know what JSON is and doesn't need to learn it.

## What it does

Everything starts closed. You see the parts of the file, how many entries each one has and how much it takes up: each row fills with yellow in proportion to its size. In a big file, that alone tells you where to look first.

From there you open what you care about, or search for it.

The part I think is most useful is comparing. Give it two versions of the same file and it tells you what is new, what is gone and which values changed. The order of things or the spaces between them don't count, because they don't mean anything to a person.

It also opens files that are JSON under another name, or close to it: GeoJSON, HAR, Jupyter notebooks, JSON Lines, JSON5, MessagePack and a few more. And it reads YAML, TOML and XML, which are written in another way but hold the same kind of thing: data with parts inside.

## AI, but not for the numbers

On devices with Apple Intelligence, WhatsInJSON can explain a file in a few words. It uses Apple's model, on the device.

While testing it I found that the model is good at telling what something is about and bad at reading figures. So the work is split: the model writes the sentence, and the code does the counting. If a summary includes a figure that isn't in the data, the app doesn't show it. It can still be wrong about the rest, so you can turn it off, and everything else works the same without it.

## Your files stay where they are

The app reads each file in place. It doesn't upload it, change it or keep a copy, and there is no account, no ads and no analytics. The [privacy policy](/projects/whatsinjson/privacy/) is short because there is not much to say.

## A home for small projects

This is also why the site looks a bit different today. The pages of [WhatsInJSON](/projects/whatsinjson/) and [StrongList](/projects/stronglist/) now look like the apps they are about, each with its own colours, type and movement, while the header and the footer remind you that you are still at my place. I would rather keep my small projects together here than buy a domain for each one.

You can try a bit of WhatsInJSON on [its page](/projects/whatsinjson/): the file at the top opens, so go ahead and tap it.

It will be free at launch. If you have a JSON file you never managed to understand, I'd like to know whether this helps: [whatsinJSON@robertovg.com](mailto:whatsinJSON@robertovg.com).
