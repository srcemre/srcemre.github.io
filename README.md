# [emresarac.com.tr](https://emresarac.com.tr)

I put my contact links on a business card and turned the back into a galactic passport. Earth let me in. Mars didn't.

[![Emre Saraç’s business card and the passport stamps on the back](assets/images/preview.png)](https://emresarac.com.tr)

Swipe or tap **Flip card** to see the stamps. Try tapping the photo, too.

I built the card with HTML, CSS and JavaScript. The stamps are SVGs and the stars move on a canvas. The site follows your reduced motion preference. You can also pause the animation at any time.

## Run locally

With Ruby and Bundler installed, run the following from the repo root.

```sh
bundle install
bundle exec jekyll serve
```

Open [localhost:4000](http://localhost:4000). GitHub Actions builds the site with Jekyll and deploys it to GitHub Pages when I push to `main`.

## Analytics

The Pages workflow supplies the Firebase settings. Local previews run without Analytics.

<details>
<summary>Card events and GA4 reports</summary>

| Event | Parameters | When it fires |
| --- | --- | --- |
| `card_view` | | The card first becomes visible after a page load |
| `card_flip` | `from`, `to`, `method` | The card flips via `button`, `swipe`, `keyboard` or `escape` |
| `social_click` | `social_platform` | A click on Instagram, GitHub or LinkedIn |
| `stamp_click` | `world` | A tap on a planet stamp |
| `seal_click` | | A tap on the federation seal |
| `easter_egg` | `egg_name` | Each play of `wink`, `ufo`, `planet` or `expiry` |
| `all_eggs_found` | | The visitor finds all four effects before reloading |
| `motion_toggle` | `motion_state` | The visitor pauses or resumes the animation |
| `card_zoom` | `card_side` | The viewport goes from normal size to zoomed in |
| `card_side_time` | `card_side`, `visible_seconds` | The card flips, the tab goes into the background or the visitor leaves |
| `project_click` | `project_id` | Reserved for future links with a `data-project` attribute |

The custom events omit pointer coordinates, link URLs and text entered by visitors.

### Reading the reports

In GA4 Explore, filter by `social_click` and group the event count by `social_platform`. Leave out the automatic `click` event to avoid counting a click twice. A click doesn't confirm that the destination loaded.

To see how many people flipped the card, compare total users for `card_flip` where `to` is `back` with total users for `card_view` over the same dates. Use `all_eggs_found` in the same comparison to see how many found all four effects.

Sum `visible_seconds` by `card_side` to compare the two sides. Idle time counts while the tab is visible. Closing the browser abruptly can drop the last interval.

</details>
