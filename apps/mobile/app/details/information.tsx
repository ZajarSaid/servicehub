import { withSubpage } from "../../src/subpage";
import { AccountProfile } from "../../src/account-profile";
function Content() {
  return <AccountProfile editing />;
}
export default withSubpage(Content);
