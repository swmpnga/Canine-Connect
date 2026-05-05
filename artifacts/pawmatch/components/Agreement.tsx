import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

export const AGREEMENT_VERSION = "1.0";
export const AGREEMENT_EFFECTIVE_DATE = "May 5, 2026";

interface AgreementContentProps {
  highlightColor?: string;
}

export function AgreementContent({ highlightColor }: AgreementContentProps) {
  const colors = useColors();
  const accent = highlightColor ?? colors.primary;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {children}
    </View>
  );

  const P = ({ children }: { children: React.ReactNode }) => (
    <Text style={[styles.body, { color: colors.foreground }]}>{children}</Text>
  );

  const Bullet = ({ children }: { children: React.ReactNode }) => (
    <View style={styles.bulletRow}>
      <Text style={[styles.bulletDot, { color: accent }]}>•</Text>
      <Text style={[styles.bulletText, { color: colors.foreground }]}>{children}</Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <Text style={[styles.heroEmoji]}>🐾</Text>
      <Text style={[styles.heroTitle, { color: colors.foreground }]}>PawMatch, LLC</Text>
      <Text style={[styles.heroSubtitle, { color: accent }]}>
        User Acceptance Agreement, Waiver of Liability,{"\n"}
        Assumption of Risk & Indemnification Agreement
      </Text>
      <Text style={[styles.meta, { color: colors.mutedForeground }]}>
        Effective {AGREEMENT_EFFECTIVE_DATE}  ·  Version {AGREEMENT_VERSION}  ·  State of Georgia, USA
      </Text>

      <View style={[styles.warnBox, { backgroundColor: accent + "15", borderColor: accent + "40" }]}>
        <Text style={[styles.warnText, { color: colors.foreground }]}>
          ⚠  PLEASE READ THIS AGREEMENT CAREFULLY BEFORE USING PAWMATCH
        </Text>
        <Text style={[styles.body, { color: colors.foreground, marginTop: 6 }]}>
          By creating an account or tapping &quot;I Agree,&quot; you acknowledge that you have read,
          understood, and agree to be legally bound by all terms contained in this Agreement. If you
          do not agree, you must not access or use the PawMatch platform. This Agreement contains a{" "}
          <Text style={{ fontFamily: "Inter_700Bold" }}>BINDING ARBITRATION CLAUSE</Text> and{" "}
          <Text style={{ fontFamily: "Inter_700Bold" }}>CLASS ACTION WAIVER</Text> that affect your
          legal rights.
        </Text>
      </View>

      <Section title="1.  Parties and Definitions">
        <P>
          This Agreement is entered into between PawMatch, LLC, a Georgia limited liability company
          (&quot;Company,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), and the
          individual registering to use the PawMatch mobile and web application (&quot;User,&quot;
          &quot;you,&quot; or &quot;your&quot;).
        </P>
        <P>
          &quot;Platform&quot; means the PawMatch application, website, software, services, and
          related features. &quot;Doggy Date&quot; means any in-person meeting arranged through the
          Platform involving one or more dogs and/or their owners. &quot;Canine Participant&quot;
          means any dog whose profile is registered on the Platform. &quot;Incident&quot; means any
          bite, scratch, injury, property damage, illness, aggressive behavior, or negative outcome
          arising from a Doggy Date. &quot;Applicable Law&quot; means all local, county, and state
          statutes of the State of Georgia, including O.C.G.A. § 51-2-7 and Fulton County Animal
          Control ordinances.
        </P>
      </Section>

      <Section title="2.  Nature of the Platform — Facilitation Only">
        <P>
          PawMatch is a technology platform that enables dog owners to discover, connect with, and
          arrange social interactions for their dogs.{" "}
          <Text style={{ fontFamily: "Inter_700Bold" }}>
            THE COMPANY DOES NOT OWN, HOUSE, TRAIN, SUPERVISE, CONTROL, INSPECT, OR MANAGE ANY
            CANINE PARTICIPANT, NOR DOES IT EMPLOY, ENDORSE, VERIFY, OR SCREEN ANY USER OR THEIR
            ANIMALS.
          </Text>
        </P>
        <P>
          All Doggy Dates are independently arranged and conducted by Users. The Company is not a
          party to any in-person interaction and assumes no responsibility for events that occur
          outside the digital environment of the Platform.
        </P>
      </Section>

      <Section title="3.  Owner Responsibility and Legal Accountability">
        <Text style={[styles.subTitle, { color: colors.foreground }]}>
          3.1  Statutory Liability Under Georgia Law
        </Text>
        <P>
          Under O.C.G.A. § 51-2-7, a dog owner may be held strictly liable for damages caused by
          their dog. You acknowledge that{" "}
          <Text style={{ fontFamily: "Inter_700Bold" }}>
            YOU BEAR SOLE, FULL, AND COMPLETE LEGAL AND FINANCIAL RESPONSIBILITY FOR YOUR DOG&apos;S
            CONDUCT
          </Text>{" "}
          before, during, and after any Doggy Date arranged through the Platform.
        </P>

        <Text style={[styles.subTitle, { color: colors.foreground }]}>
          3.2  Specific Owner Obligations
        </Text>
        <P>By using the Platform, you represent, warrant, and covenant that:</P>
        <Bullet>
          Your dog is current on all vaccinations required by Georgia law and local ordinances,
          including rabies vaccination pursuant to O.C.G.A. § 31-19-5;
        </Bullet>
        <Bullet>
          Your dog is licensed as required by your county or municipal authority;
        </Bullet>
        <Bullet>
          You have not misrepresented your dog&apos;s temperament, behavioral history, or health
          status, including any history of aggression, biting, or prior Incidents;
        </Bullet>
        <Bullet>
          You will maintain direct physical control of your dog at all times during any Doggy Date,
          including the use of a leash, harness, or muzzle as reasonably required;
        </Bullet>
        <Bullet>
          You will immediately disclose any known behavioral issues or medical conditions to a
          matched User prior to meeting;
        </Bullet>
        <Bullet>
          You will comply with all park regulations and venue policies at any location chosen for a
          Doggy Date;
        </Bullet>
        <Bullet>
          You will not bring to any Doggy Date any dog that is sick, in heat, injured, or showing
          signs of aggression;
        </Bullet>
        <Bullet>
          You will obtain and maintain adequate pet owner liability or homeowners/renters insurance
          covering dog-related incidents.
        </Bullet>

        <Text style={[styles.subTitle, { color: colors.foreground }]}>
          3.3  Breed-Specific Considerations
        </Text>
        <P>
          Users are solely responsible for ensuring compliance with all applicable breed-specific
          legislation in the jurisdiction where any Doggy Date occurs.
        </P>

        <Text style={[styles.subTitle, { color: colors.foreground }]}>
          3.4  Assumption of Risk — Dog Behavior
        </Text>
        <View style={[styles.warnBox, { backgroundColor: accent + "10", borderColor: accent + "30" }]}>
          <Text style={[styles.warnText, { color: colors.foreground }]}>
            ⚠  IMPORTANT — VOLUNTARY ASSUMPTION OF RISK
          </Text>
          <Text style={[styles.body, { color: colors.foreground, marginTop: 6 }]}>
            You expressly and voluntarily assume ALL RISKS associated with arranging and
            participating in Doggy Dates, including dog bites, scratches, knockdowns, allergic
            reactions, disease transmission, emotional distress, and property damage. No dog is
            entirely predictable.
          </Text>
        </View>
      </Section>

      <Section title="4.  Comprehensive Waiver and Release of Liability">
        <P>
          TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, YOU UNCONDITIONALLY AND IRREVOCABLY
          RELEASE, DISCHARGE, AND HOLD HARMLESS PawMatch, LLC and its members, managers, officers,
          employees, contractors, agents, affiliates, successors, and assigns (the &quot;Released
          Parties&quot;) from any and all claims arising out of or related to:
        </P>
        <Bullet>Any Incident occurring before, during, or after a Doggy Date;</Bullet>
        <Bullet>Any injury or death to any person, including bystanders;</Bullet>
        <Bullet>Any injury, illness, death, or aggression between Canine Participants;</Bullet>
        <Bullet>Any property damage caused by a Canine Participant;</Bullet>
        <Bullet>Transmission of parasites, bacteria, viruses, or other communicable conditions;</Bullet>
        <Bullet>Any misrepresentation by another User about their dog;</Bullet>
        <Bullet>Loss, theft, or damage to personal property at the site of a Doggy Date;</Bullet>
        <Bullet>Emotional distress resulting from a negative Doggy Date experience.</Bullet>
        <P>
          This release applies to claims arising from negligence, strict liability, breach of
          warranty, or any other legal theory, except claims arising from the Company&apos;s
          intentional misconduct or gross negligence as finally adjudicated.
        </P>
      </Section>

      <Section title="5.  Indemnification">
        <P>
          You agree to DEFEND, INDEMNIFY, AND HOLD HARMLESS the Released Parties from any
          third-party claims, suits, losses, damages, judgments, fines, and expenses (including
          attorneys&apos; fees) arising from your use of the Platform, your dog&apos;s conduct, any
          breach of this Agreement, your violation of Applicable Law, or any inaccuracy in your
          dog&apos;s profile.
        </P>
      </Section>

      <Section title="6.  Limitation of the Company's Liability">
        <P>
          TO THE MAXIMUM EXTENT PERMITTED BY GEORGIA AND FEDERAL LAW, IN NO EVENT SHALL THE
          RELEASED PARTIES BE LIABLE FOR ANY INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL,
          EXEMPLARY, OR PUNITIVE DAMAGES. The Company&apos;s total aggregate liability shall not
          exceed the greater of (a) amounts paid to the Company in the prior twelve (12) months or
          (b) One Hundred U.S. Dollars ($100.00).
        </P>
      </Section>

      <Section title="7.  User Conduct Standards and Safety Protocols">
        <P>You agree to comply with the following safety standards at all Doggy Dates:</P>
        <Bullet>
          Conduct an off-leash visual assessment from a safe distance before allowing dogs to make
          physical contact;
        </Bullet>
        <Bullet>
          Ensure both dogs show neutral or positive body language before introducing them on leash;
        </Bullet>
        <Bullet>
          Have a plan to safely interrupt a negative interaction (never place hands between dogs in
          an active altercation);
        </Bullet>
        <Bullet>Carry vaccination records and emergency veterinary contact information;</Bullet>
        <Bullet>Immediately report any Incident or User misconduct via the in-app reporting feature;</Bullet>
        <Bullet>
          Do not consume alcohol or controlled substances in quantities that impair your ability to
          supervise your dog;
        </Bullet>
        <Bullet>Supervise children under 18 at all times.</Bullet>
      </Section>

      <Section title="8.  Emergency Procedures and Reporting Obligations">
        <P>In the event of any Incident during a Doggy Date, the User whose dog caused or contributed agrees to:</P>
        <Bullet>Ensure safety of all persons and animals and render reasonable assistance;</Bullet>
        <Bullet>Contact 911 if any person requires medical attention;</Bullet>
        <Bullet>Seek prompt veterinary care for any injured animal;</Bullet>
        <Bullet>
          Comply with Georgia bite-reporting obligations under O.C.G.A. § 31-19-1 et seq.;
        </Bullet>
        <Bullet>
          Report the Incident to PawMatch within twenty-four (24) hours via the in-app tool or
          safety@pawmatch.com;
        </Bullet>
        <Bullet>Cooperate with any animal control or law enforcement inquiry.</Bullet>
        <P>
          <Text style={{ fontFamily: "Inter_700Bold" }}>
            FAILURE TO REPORT A KNOWN INCIDENT MAY RESULT IN IMMEDIATE ACCOUNT SUSPENSION
          </Text>{" "}
          and may expose the User to additional civil and criminal liability under Georgia law.
        </P>
      </Section>

      <Section title="9.  Platform Policies — Prohibited Conduct">
        <P>The following conduct is strictly prohibited and will result in account termination:</P>
        <Bullet>
          Creating a profile for a dog declared &quot;dangerous&quot; or &quot;vicious&quot; by any
          governmental authority;
        </Bullet>
        <Bullet>
          Misrepresenting vaccination status, breed, age, temperament, or behavioral history;
        </Bullet>
        <Bullet>Failing to disclose a known prior bite history or aggressive Incident;</Bullet>
        <Bullet>
          Using the Platform to arrange animal fighting or any activity prohibited under O.C.G.A.
          § 16-12-37;
        </Bullet>
        <Bullet>Harassing, threatening, or intimidating other Users;</Bullet>
        <Bullet>
          Bringing a visibly ill, injured, or pregnant dog to a Doggy Date without full prior
          disclosure.
        </Bullet>
      </Section>

      <Section title="10.  Profile Accuracy and Ongoing Disclosure">
        <P>
          You represent that all information in your profile is truthful, accurate, and current. You
          agree to update your profile promptly upon any material change in your dog&apos;s health,
          behavioral status, vaccination records, or veterinary findings.
        </P>
      </Section>

      <Section title="11.  Dispute Resolution — Binding Arbitration">
        <View style={[styles.warnBox, { backgroundColor: accent + "10", borderColor: accent + "30" }]}>
          <Text style={[styles.warnText, { color: colors.foreground }]}>
            ⚠  BINDING ARBITRATION — PLEASE READ
          </Text>
          <Text style={[styles.body, { color: colors.foreground, marginTop: 6 }]}>
            Any dispute arising out of this Agreement shall be resolved by{" "}
            <Text style={{ fontFamily: "Inter_700Bold" }}>BINDING INDIVIDUAL ARBITRATION</Text>{" "}
            administered by the American Arbitration Association under its Consumer Arbitration
            Rules. BY AGREEING TO ARBITRATION, YOU WAIVE YOUR RIGHT TO A JURY TRIAL. You also waive
            any right to bring or participate in a class action.
          </Text>
        </View>
        <P>
          The arbitration shall be conducted in Atlanta, Georgia, in English. Disputes under
          $10,000 may be resolved via documents-only arbitration. This clause does not apply to
          intellectual property claims or small claims court actions in the Magistrate Court of
          Fulton County, Georgia.
        </P>
      </Section>

      <Section title="12.  Governing Law and Venue">
        <P>
          This Agreement shall be governed by the laws of the State of Georgia. For matters not
          subject to arbitration, exclusive venue shall be the state or federal courts located in
          Fulton County, Georgia.
        </P>
      </Section>

      <Section title="13.  Children and Minors">
        <P>
          The Platform is intended for individuals eighteen (18) years of age or older. By
          registering, you represent that you are at least eighteen (18) years of age.
        </P>
      </Section>

      <Section title="14.  Privacy and Data Use">
        <P>
          Your use of the Platform is also governed by the PawMatch Privacy Policy. You consent to
          the collection of geolocation data, profile information, and usage analytics. Location
          data is used solely to facilitate proximity-based matching and is not sold to third
          parties for advertising.
        </P>
      </Section>

      <Section title="15.  Modification of Agreement">
        <P>
          PawMatch may modify this Agreement by posting an updated version with a revised effective
          date. If a modification materially reduces your rights, the Company will provide at least
          thirty (30) days&apos; notice via the email on file.
        </P>
      </Section>

      <Section title="16.  Severability and Entire Agreement">
        <P>
          If any provision is held invalid, it shall be modified to the minimum extent necessary,
          and the remaining provisions shall remain in full force. This Agreement constitutes the
          entire agreement between you and PawMatch, LLC.
        </P>
      </Section>

      <Section title="17.  No Waiver">
        <P>
          The Company&apos;s failure to enforce any provision shall not constitute a waiver of such
          provision.
        </P>
      </Section>

      <Section title="18.  Contact Information and Legal Notices">
        <P>
          PawMatch, LLC — Legal Department, Atlanta, Georgia.{"\n"}
          legal@pawmatch.com  |  safety@pawmatch.com
        </P>
        <P>
          All legal notices must be sent by certified U.S. mail with return receipt requested. Notice
          to Users may be delivered via email to the address on file.
        </P>
      </Section>

      <Section title="User Acknowledgment and Electronic Signature">
        <P>By tapping &quot;I Agree,&quot; you acknowledge that:</P>
        <Bullet>You have read this Agreement in its entirety and understand its legal significance;</Bullet>
        <Bullet>
          You are at least 18 years of age and have full legal capacity to enter into a binding
          contract;
        </Bullet>
        <Bullet>You accept all terms, obligations, waivers, and disclaimers contained herein;</Bullet>
        <Bullet>
          You understand that this Agreement constitutes a legally binding contract under Georgia
          law.
        </Bullet>
        <P>
          Electronic signatures are valid under the Georgia Electronic Records and Signatures Act
          (O.C.G.A. § 10-12-1 et seq.) and the federal E-SIGN Act (15 U.S.C. § 7001 et seq.). A
          digital record of your acceptance, including timestamp and account information, is
          retained by PawMatch, LLC.
        </P>
      </Section>

      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        PawMatch, LLC  ·  Atlanta, Georgia  ·  Version {AGREEMENT_VERSION}  ·  Effective{" "}
        {AGREEMENT_EFFECTIVE_DATE}{"\n"}
        For legal inquiries: legal@pawmatch.com
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingBottom: 8 },
  heroEmoji: { fontSize: 44, textAlign: "center", marginBottom: 4 },
  heroTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  meta: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 16,
  },
  warnBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginVertical: 10,
  },
  warnText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  section: { marginTop: 18 },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
  },
  subTitle: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginTop: 10,
    marginBottom: 4,
  },
  body: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
    marginBottom: 8,
  },
  bulletRow: { flexDirection: "row", marginBottom: 6, paddingRight: 4 },
  bulletDot: { fontSize: 14, marginRight: 8, lineHeight: 20 },
  bulletText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  footer: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 24,
    lineHeight: 16,
  },
});
