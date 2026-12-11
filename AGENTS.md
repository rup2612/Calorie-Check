<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Store country as an ISO region code and share the country list between profile and meal validation so local context stays consistent.
- Pass country and goal for both camera and upload analysis; use country for food context and suggestions, never to alter the daily calorie formula.
- Run AI Gateway SDK calls inside server handlers and keep generated contracts in src/generated/ai-gateway so inference remains server-only and typed.
- Format diet suggestion strings into semantic list items in the results UI; keep the analysis response contract unchanged for presentation-only changes.
- Keep photo-free diet plans in the client-safe diet-plan helper, separate from meal analysis, so Skip requires no AI request or invented meal calories.
