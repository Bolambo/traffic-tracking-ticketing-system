import type { Profile } from "@/modules/auth/types/auth";
import type { NavigationItem } from "@/modules/auth/types/auth";
import { LogoutButton } from "@/modules/auth/components/logout-button";
import { PrimaryNavigation } from "./primary-navigation";

export function ApplicationHeader({
  profile,
  navigation,
}: {
  profile: Profile;
  navigation: readonly NavigationItem[];
}) {
  return (
    <header className="application-header print-hidden">
      <div className="application-header-inner">
        <div className="application-brand">
          <div aria-hidden="true" className="application-brand-mark">TT</div>
          <div className="application-brand-copy">
            <p className="application-brand-title">Traffic Tracking and Ticket System</p>
            <p className="application-brand-subtitle">Traffic administration · Enugu</p>
          </div>
        </div>

        <PrimaryNavigation
          items={navigation}
          userName={profile.full_name}
          userRole={profile.role}
          variant="mobile"
        />

        <div className="application-user">
          <div className="application-user-copy">
            <p className="application-user-name">{profile.full_name}</p>
            <p className="application-user-role">{profile.role.replaceAll("_", " ")}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
