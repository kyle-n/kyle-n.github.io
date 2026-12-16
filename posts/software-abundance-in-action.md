---
layout: post
title: Software abundance in action
description: The value of making hyper-specific apps.
date: 2026-12-15
keywords: ai, showcase, apple, swift
---

[1]: https://www.instagram.com/bearfeetrunclub/
[2]: https://www.strava.com/clubs/2192847
[3]: https://www.mapmyrun.com/us/
[4]: /blog/ai-might-replace-products
[5]: https://github.com/kyle-n/grid-my-run
[6]: https://chatgpt.com/s/cx_6b21f100779c8191ae776e45311dff56

In a [previous post][4], I said AI threatens traditional software companies because it lets you effortlessly generate hyper-specific tools just for you.

Well, I've done that. Meet **Grid My Run**.

![A screenshot of an iPhone app. The top has a map with a route, the bottom text directions for that route](grid-my-run-filled.webp)

(The name is a play on [Map My Run][3])

Every Thursday, I go running with Bear Feet Run Club ([Instagram][1], [Strava][2]). We always change the route, so every week I print maps. Each map has the route on one side and written directions on the other.

![Two maps side by side. One shows the route, the other written directions](bear-feet-map.webp)

To make these, I go to the library and print a double-sided color page. The front has a 3x3 grid of map images, and the back a 3x3 grid of the written directions. When you cut it up, it makes these little squares.

Originally, I used an online collage maker to make the grids. I had to drag the map and directions image into the grid 9 times each, then save _those_ as images to put into a Word doc. The doc had zero-width margins with the map grid on the first page and the directions grid on the second. Print double-sided and cut out.

This was a pain, so I had ChatGPT do the grid for me. Turns out frontier AI models are extrenely capable of turning an image into a 3x3 version of itself.

This seemed like a waste of tokens, though, so I had Codex write me an app. You can read the [source code][5]. It's a basic UIKit iPhone app that takes an image and a list of directions and spits out a two-page Word doc with a grid of the map and directions on each page.

It's a small, silly app, but the implications are striking.

Making it was _easy_. I wrote a short design doc and Codex had a prototype in 15 minutes. You can see for yourself in the [transcript](https://chatgpt.com/s/cx_6b21f100779c8191ae776e45311dff56). It even built and ran the app on my phone. I had to prompt it twice to fix some errors, but it fixed them. I had an app in under 30 minutes

I looked over the code it produced and was impressed. I absolutely don't know how to use CoreGraphics or any of the fiddly UIKit APIs, but AI does. It effortlessly whipped up image transformations that would have taken me hours to learn.

It also wrote good code, though some of that may be from my prompt. I took some advice from [Steve Troughton-Smith](https://mastodon.social/@stroughtonsmith) and told it to write all UIKit. I personally prefer SwiftUI, a simpler declarative framework, but the AI doesn't need that. It can just write UIKit and do all the nasty `NSLayoutConstraint`s itself. Makes you wonder about the future of SwiftUI.

The AI even did well on the icon. I wrote:

```
Give me a couple icon options for the app. Favor simple, geometric shapes
```

![Two app logos. The left has a grid with a route on top, and the right has a map with a grid on top](grid-my-run-logos.webp)

The one on the left is now on my home screen.

What's cool about Grid My Run, other than the time I'll save using it, is it would've never existed without AI. I just never would have spent a week learning CoreGraphics and tinkering with something that'll only save a couple minutes every week. I definitely wouldn't have spent the time photoshopping an icon.

But AI makes software abundant. Now you can just... make anything. Doesn't mean anyone will care or buy it. That seems less likely than ever. But you can build it.
