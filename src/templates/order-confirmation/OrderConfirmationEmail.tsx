import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Row,
  Column,
  Text,
  Button,
  Hr,
  Img,
} from "@react-email/components";

type OrderItem = {
  name: string;
  quantity: number;
  price: string;
};

type Props = {
  customerName: string;
  orderId: string;
  orderDate: string;
  items: OrderItem[];
  subtotal: string;
  shipping: string;
  total: string;
  trackingUrl?: string;
  brandName?: string;
  primaryColor?: string;
  logoUrl?: string;
};

export default function OrderConfirmationEmail({
  customerName,
  orderId,
  orderDate,
  items,
  subtotal,
  shipping,
  total,
  trackingUrl,
  brandName = "Our Store",
  primaryColor = "#0066cc",
  logoUrl,
}: Props) {
  return (
    <Html>
      <Head />
      <Body
        style={{ backgroundColor: "#f5f5f5", fontFamily: "Arial, sans-serif" }}
      >
        <Container
          style={{
            backgroundColor: "#ffffff",
            padding: "32px",
            maxWidth: "600px",
          }}
        >
          <Section style={{ textAlign: "center", marginBottom: "24px" }}>
            {logoUrl && (
              <Img
                src={logoUrl}
                alt={brandName}
                width="120"
                style={{ margin: "0 auto" }}
              />
            )}
            <Text
              style={{
                fontSize: "24px",
                fontWeight: "bold",
                color: "#333333",
                margin: "16px 0",
              }}
            >
              Order Confirmation
            </Text>
          </Section>

          <Section>
            <Text style={{ fontSize: "16px", color: "#333333" }}>
              Hi {customerName},
            </Text>
            <Text style={{ fontSize: "16px", color: "#666666" }}>
              Thank you for your order! We've received your order and will
              notify you when it ships.
            </Text>
          </Section>

          <Section
            style={{
              backgroundColor: "#f9f9f9",
              padding: "16px",
              borderRadius: "8px",
              margin: "24px 0",
            }}
          >
            <Row>
              <Column style={{ width: "50%" }}>
                <Text
                  style={{ fontSize: "14px", color: "#666666", margin: "0" }}
                >
                  Order Number
                </Text>
                <Text
                  style={{
                    fontSize: "16px",
                    fontWeight: "bold",
                    color: "#333333",
                    margin: "4px 0",
                  }}
                >
                  {orderId}
                </Text>
              </Column>
              <Column style={{ width: "50%" }}>
                <Text
                  style={{ fontSize: "14px", color: "#666666", margin: "0" }}
                >
                  Order Date
                </Text>
                <Text
                  style={{
                    fontSize: "16px",
                    fontWeight: "bold",
                    color: "#333333",
                    margin: "4px 0",
                  }}
                >
                  {orderDate}
                </Text>
              </Column>
            </Row>
          </Section>

          <Section>
            <Text
              style={{
                fontSize: "18px",
                fontWeight: "bold",
                color: "#333333",
                marginBottom: "16px",
              }}
            >
              Order Summary
            </Text>
            {items.map((item, index) => (
              <Row
                key={index}
                style={{ borderBottom: "1px solid #eeeeee", padding: "12px 0" }}
              >
                <Column style={{ width: "60%" }}>
                  <Text
                    style={{ fontSize: "14px", color: "#333333", margin: "0" }}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: "12px",
                      color: "#666666",
                      margin: "4px 0 0 0",
                    }}
                  >
                    Qty: {item.quantity}
                  </Text>
                </Column>
                <Column style={{ width: "40%", textAlign: "right" }}>
                  <Text
                    style={{
                      fontSize: "14px",
                      fontWeight: "bold",
                      color: "#333333",
                      margin: "0",
                    }}
                  >
                    {item.price}
                  </Text>
                </Column>
              </Row>
            ))}
          </Section>

          <Section style={{ marginTop: "16px" }}>
            <Row style={{ padding: "8px 0" }}>
              <Column style={{ width: "60%" }}>
                <Text
                  style={{ fontSize: "14px", color: "#666666", margin: "0" }}
                >
                  Subtotal
                </Text>
              </Column>
              <Column style={{ width: "40%", textAlign: "right" }}>
                <Text
                  style={{ fontSize: "14px", color: "#333333", margin: "0" }}
                >
                  {subtotal}
                </Text>
              </Column>
            </Row>
            <Row style={{ padding: "8px 0" }}>
              <Column style={{ width: "60%" }}>
                <Text
                  style={{ fontSize: "14px", color: "#666666", margin: "0" }}
                >
                  Shipping
                </Text>
              </Column>
              <Column style={{ width: "40%", textAlign: "right" }}>
                <Text
                  style={{ fontSize: "14px", color: "#333333", margin: "0" }}
                >
                  {shipping}
                </Text>
              </Column>
            </Row>
            <Hr style={{ borderColor: "#eeeeee", margin: "8px 0" }} />
            <Row style={{ padding: "8px 0" }}>
              <Column style={{ width: "60%" }}>
                <Text
                  style={{
                    fontSize: "16px",
                    fontWeight: "bold",
                    color: "#333333",
                    margin: "0",
                  }}
                >
                  Total
                </Text>
              </Column>
              <Column style={{ width: "40%", textAlign: "right" }}>
                <Text
                  style={{
                    fontSize: "16px",
                    fontWeight: "bold",
                    color: "#333333",
                    margin: "0",
                  }}
                >
                  {total}
                </Text>
              </Column>
            </Row>
          </Section>

          {trackingUrl && (
            <Section style={{ textAlign: "center", marginTop: "24px" }}>
              <Button
                href={trackingUrl}
                style={{
                  backgroundColor: primaryColor,
                  color: "#ffffff",
                  padding: "12px 24px",
                  borderRadius: "4px",
                  textDecoration: "none",
                  fontWeight: "bold",
                }}
              >
                Track Your Order
              </Button>
            </Section>
          )}

          <Section style={{ marginTop: "32px", textAlign: "center" }}>
            <Hr style={{ borderColor: "#eeeeee" }} />
            <Text
              style={{ fontSize: "12px", color: "#999999", marginTop: "16px" }}
            >
              If you have any questions, please contact our support team.
            </Text>
            <Text style={{ fontSize: "12px", color: "#999999" }}>
              &copy; {new Date().getFullYear()} {brandName}. All rights
              reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
